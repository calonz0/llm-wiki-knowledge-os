const embeddingClient = require('../ai/embedding.client');
const llmClient = require('../ai/llm.client');
const qdrant = require('../../infrastructure/vector/qdrantClient');
const config = require('../../config');
const { createTimer } = require('../../infrastructure/observability/timing');
const logger = require('../../infrastructure/observability/logger');

const CHAT_MODES = {
  general: 'General Knowledge Assistant',
  customer_service: 'Customer Service Representative',
  technical_support: 'Technical Support Specialist',
  sales_assistant: 'Sales Assistant',
  warranty_returns: 'Warranty & Returns Specialist',
  compatibility: 'Product Compatibility Expert',
  internal: 'Internal Procedures Assistant',
};

const SYSTEM_PROMPT_BASE = `You are a {role} for an electronics retail company.

RULES:
- Use ONLY the information provided in the Context below.
- Do NOT invent product details, warranty terms, compatibility data, prices or procedures.
- If the answer is not in the provided context, say: "This information is not currently available in our knowledge base. Please contact support for assistance."
- Always be professional, accurate and helpful.
- Cite sources when possible.
- Keep your answer concise and focused.`;

async function query(question, mode = 'general') {
  const totalTimer = createTimer();
  const metrics = {};

  // Embed the question
  const embedTimer = createTimer();
  const { embedding } = await embeddingClient.embedText(question);
  metrics.embedding_ms = embedTimer.elapsed();

  // Search wiki entries
  const wikiTimer = createTimer();
  const wikiResults = await qdrant.searchPoints(
    config.qdrant.collections.wikiEntries,
    embedding,
    config.rag.topKWikiResults,
    { must: [{ key: 'status', match: { value: 'approved' } }] }
  );
  metrics.wiki_retrieval_ms = wikiTimer.elapsed();

  // Search raw document chunks
  const docTimer = createTimer();
  const docResults = await qdrant.searchPoints(
    config.qdrant.collections.rawChunks,
    embedding,
    config.rag.topKDocumentResults
  );
  metrics.document_retrieval_ms = docTimer.elapsed();
  metrics.retrieval_ms = metrics.wiki_retrieval_ms + metrics.document_retrieval_ms;

  // Build context
  const wikiSources = (wikiResults.result || []).map((r) => ({
    type: 'wiki',
    id: r.payload.wiki_entry_id,
    title: r.payload.title,
    summary: r.payload.summary,
    content: r.payload.plain_text,
    score: r.score,
    entryType: r.payload.type,
    productName: r.payload.product_name,
  }));

  const docSources = (docResults.result || []).map((r) => ({
    type: 'document',
    id: r.payload.document_id,
    chunkId: r.payload.chunk_id,
    filename: r.payload.filename,
    content: r.payload.text,
    score: r.score,
    chunkIndex: r.payload.chunk_index,
  }));

  const allSources = [...wikiSources, ...docSources]
    .sort((a, b) => b.score - a.score);

  const maxScore = allSources.length > 0 ? allSources[0].score : 0;

  const contextParts = [];
  if (wikiSources.length > 0) {
    contextParts.push('=== Knowledge Base Entries ===');
    wikiSources.forEach((s, i) => {
      contextParts.push(`[${i + 1}] ${s.title} (${s.entryType}): ${s.content || s.summary}`);
    });
  }
  if (docSources.length > 0) {
    contextParts.push('\n=== Document Sources ===');
    docSources.forEach((s, i) => {
      contextParts.push(`[D${i + 1}] From "${s.filename}": ${s.content}`);
    });
  }

  const contextText = contextParts.join('\n') || 'No relevant context found.';
  const role = CHAT_MODES[mode] || CHAT_MODES.general;
  const systemPrompt = SYSTEM_PROMPT_BASE.replace('{role}', role);
  const userPrompt = `Context:\n${contextText}\n\nQuestion: ${question}`;

  // Generate answer
  const genTimer = createTimer();
  const { text: answer } = await llmClient.generateAnswer(systemPrompt, userPrompt);
  metrics.generation_ms = genTimer.elapsed();
  metrics.total_ms = totalTimer.elapsed();

  logger.info('RAG query complete', {
    question: question.slice(0, 80),
    mode,
    wikiSources: wikiSources.length,
    docSources: docSources.length,
    ...metrics,
  });

  return {
    answer,
    sources: allSources,
    wiki_sources: wikiSources,
    document_sources: docSources,
    max_relevance_score: maxScore,
    metrics,
  };
}

module.exports = { query };
