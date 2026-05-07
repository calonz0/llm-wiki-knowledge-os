const fetch = require('node-fetch');
const config = require('../../config');
const logger = require('../../infrastructure/observability/logger');

const OLLAMA_URL = config.ollama.url;

async function generateEmbedding(text, model) {
  const start = Date.now();
  const res = await fetch(`${OLLAMA_URL}/api/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: model || config.ollama.embeddingModel, prompt: text }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Ollama embedding error ${res.status}: ${body}`);
  }

  const data = await res.json();
  const elapsed = Date.now() - start;
  logger.debug('Embedding generated', { model, elapsed_ms: elapsed, dim: data.embedding?.length });
  return { embedding: data.embedding, elapsed_ms: elapsed };
}

async function generateCompletion(prompt, model, options = {}) {
  const start = Date.now();
  const body = {
    model: model || config.ollama.llmModel,
    prompt,
    stream: false,
    options: {
      temperature: options.temperature || 0.2,
      num_predict: options.maxTokens || 2048,
      top_p: options.topP || 0.9,
    },
  };

  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Ollama generate error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  const elapsed = Date.now() - start;
  logger.debug('Completion generated', { model, elapsed_ms: elapsed, tokens: data.eval_count });
  return { text: data.response, elapsed_ms: elapsed, tokens: data.eval_count };
}

async function generateChat(messages, model, options = {}) {
  const start = Date.now();
  const body = {
    model: model || config.ollama.llmModel,
    messages,
    stream: false,
    options: {
      temperature: options.temperature || 0.2,
      num_predict: options.maxTokens || 2048,
    },
  };

  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Ollama chat error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  const elapsed = Date.now() - start;
  logger.debug('Chat completion generated', { model, elapsed_ms: elapsed });
  return { text: data.message?.content || '', elapsed_ms: elapsed };
}

async function listModels() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.models || [];
  } catch {
    return [];
  }
}

async function checkHealth() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
}

module.exports = { generateEmbedding, generateCompletion, generateChat, listModels, checkHealth };
