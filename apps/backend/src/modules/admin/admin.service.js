const { checkConnection } = require('../../infrastructure/database/pool');
const { checkHealth: qdrantHealth, getCollectionInfo } = require('../../infrastructure/vector/qdrantClient');
const { checkHealth: redisHealth } = require('../../infrastructure/queue/redisClient');
const { checkHealth: ollamaHealth, listModels } = require('../ai/ollama.client');
const { getQueueStats } = require('../ingestion/ingestion.service');
const graphService = require('../graph/graph.service');
const documentService = require('../documents/document.service');
const wikiService = require('../wiki/wiki.service');
const qualityService = require('../quality/quality.service');
const config = require('../../config');

async function getSystemStatus() {
  const [
    dbOk, qdrantOk, redisOk, ollamaOk,
    ollamaModels, queueStats, graphStats, docStats, wikiStats, qualitySummary,
  ] = await Promise.allSettled([
    checkConnection(),
    qdrantHealth(),
    redisHealth(),
    ollamaHealth(),
    listModels(),
    getQueueStats(),
    graphService.getStats(),
    documentService.getStats(),
    wikiService.getStats(),
    qualityService.getSummary(),
  ]);

  const getValue = (result) => result.status === 'fulfilled' ? result.value : null;

  // Get collection info
  let rawChunksInfo = null, wikiEntriesInfo = null;
  try {
    rawChunksInfo = await getCollectionInfo(config.qdrant.collections.rawChunks);
    wikiEntriesInfo = await getCollectionInfo(config.qdrant.collections.wikiEntries);
  } catch {
    // Collections may not exist yet
  }

  return {
    services: {
      postgresql: { status: getValue(dbOk) ? 'healthy' : 'error' },
      qdrant: { status: getValue(qdrantOk) ? 'healthy' : 'error' },
      redis: { status: getValue(redisOk) ? 'healthy' : 'error' },
      ollama: { status: getValue(ollamaOk) ? 'healthy' : 'error' },
    },
    models: {
      active_llm: config.ollama.llmModel,
      active_embedding: config.ollama.embeddingModel,
      available: getValue(ollamaModels) ? getValue(ollamaModels).map((m) => m.name) : [],
    },
    collections: {
      raw_chunks: rawChunksInfo?.result || null,
      wiki_entries: wikiEntriesInfo?.result || null,
    },
    queue: getValue(queueStats) || {},
    graph: getValue(graphStats) || {},
    documents: getValue(docStats) || {},
    wiki: getValue(wikiStats) || {},
    quality: getValue(qualitySummary) || {},
  };
}

module.exports = { getSystemStatus };
