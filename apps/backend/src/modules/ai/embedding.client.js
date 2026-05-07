const ollama = require('./ollama.client');
const config = require('../../config');

async function embedText(text) {
  const cleanText = text.replace(/\s+/g, ' ').trim().slice(0, 8192);
  return ollama.generateEmbedding(cleanText, config.ollama.embeddingModel);
}

async function embedBatch(texts) {
  const results = [];
  for (const text of texts) {
    const result = await embedText(text);
    results.push(result);
  }
  return results;
}

module.exports = { embedText, embedBatch };
