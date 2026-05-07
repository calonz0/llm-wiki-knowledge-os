const chatRepo = require('./chat.repository');
const ragService = require('../rag/rag.service');
const trainingService = require('../training/training.service');
const gapsService = require('../knowledgeGaps/gaps.service');
const graphService = require('../graph/graph.service');
const qualityService = require('../quality/quality.service');
const config = require('../../config');
const logger = require('../../infrastructure/observability/logger');

const LOW_RELEVANCE_THRESHOLD = 0.35;

async function createSession(data) {
  return chatRepo.createSession(data);
}

async function listSessions() {
  return chatRepo.listSessions();
}

async function getSession(id) {
  const session = await chatRepo.findSessionById(id);
  if (!session) throw new Error(`Session not found: ${id}`);
  const messages = await chatRepo.getMessages(id);
  return { session, messages };
}

async function sendMessage(sessionId, question, mode) {
  let session = await chatRepo.findSessionById(sessionId);
  if (!session) throw new Error(`Session not found: ${sessionId}`);

  // Save user message
  await chatRepo.saveMessage({
    sessionId,
    role: 'user',
    content: question,
  });
  await chatRepo.incrementMessageCount(sessionId);

  // Auto-title session on first message
  if (session.message_count === 0) {
    const title = question.slice(0, 80);
    await chatRepo.updateSessionTitle(sessionId, title);
  }

  // RAG query
  const ragResult = await ragService.query(question, mode || session.mode);

  // Save assistant message
  const assistantMsg = await chatRepo.saveMessage({
    sessionId,
    role: 'assistant',
    content: ragResult.answer,
    sources: ragResult.sources,
    timingMetrics: ragResult.metrics,
    modelUsed: config.ollama.llmModel,
  });
  await chatRepo.incrementMessageCount(sessionId);

  // Quality event
  await qualityService.recordEvent({
    eventType: 'chat_answer',
    messageId: assistantMsg.id,
    sessionId,
    question,
    answer: ragResult.answer,
    retrievalScore: ragResult.max_relevance_score,
    retrievalMs: ragResult.metrics.retrieval_ms,
    generationMs: ragResult.metrics.generation_ms,
    totalMs: ragResult.metrics.total_ms,
  });

  // Knowledge gap detection
  if (ragResult.max_relevance_score < LOW_RELEVANCE_THRESHOLD) {
    await gapsService.recordGap({
      question,
      sessionId,
      messageId: assistantMsg.id,
      retrievalScore: ragResult.max_relevance_score,
    });
  }

  // Graph: chat used sources
  if (ragResult.wiki_sources.length > 0) {
    for (const src of ragResult.wiki_sources) {
      await graphService.upsertEdge({
        sourceType: 'chat_session',
        sourceId: sessionId,
        targetType: 'wiki_entry',
        targetId: src.id,
        relationship: 'used_in_chat',
      });
    }
  }

  logger.info('Chat message processed', {
    sessionId,
    question: question.slice(0, 60),
    sources: ragResult.sources.length,
    ...ragResult.metrics,
  });

  return {
    message: assistantMsg,
    answer: ragResult.answer,
    wiki_sources: ragResult.wiki_sources,
    document_sources: ragResult.document_sources,
    metrics: ragResult.metrics,
  };
}

async function submitFeedback(messageId, feedbackData) {
  const message = await chatRepo.findMessageById(messageId);
  if (!message) throw new Error(`Message not found: ${messageId}`);

  const feedback = await chatRepo.saveFeedback({
    messageId,
    sessionId: message.session_id,
    ...feedbackData,
  });

  // Quality event
  await qualityService.recordEvent({
    eventType: 'feedback',
    messageId,
    sessionId: message.session_id,
    feedbackLabel: feedbackData.label,
  });

  // Auto-create training example from negative feedback
  if (['not_helpful', 'wrong_source', 'wrong_answer'].includes(feedbackData.label)) {
    const msgContent = message.content;
    await trainingService.createFromFeedback({
      sourceType: 'chat_feedback',
      inputQuestion: null,
      originalAnswer: msgContent,
      correctedAnswer: feedbackData.correctedAnswer,
      feedbackLabel: feedbackData.label,
      messageId,
    });
  }

  return feedback;
}

async function saveAsWikiEntry(messageId, userId) {
  const message = await chatRepo.findMessageById(messageId);
  if (!message) throw new Error(`Message not found: ${messageId}`);

  // Training example
  await trainingService.createFromFeedback({
    sourceType: 'chat_correction',
    originalAnswer: message.content,
    idealAnswer: message.content,
    feedbackLabel: 'save_as_wiki',
    messageId,
  });

  return { message: 'Saved as training example. Use Wiki Editor to create a formal entry.' };
}

module.exports = {
  createSession, listSessions, getSession, sendMessage, submitFeedback, saveAsWikiEntry,
};
