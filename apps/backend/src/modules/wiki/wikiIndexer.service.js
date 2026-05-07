const { v4: uuidv4 } = require('uuid');
const wikiRepo = require('./wiki.repository');
const embeddingClient = require('../ai/embedding.client');
const qdrant = require('../../infrastructure/vector/qdrantClient');
const config = require('../../config');
const logger = require('../../infrastructure/observability/logger');

async function indexWikiEntry(entryId) {
  const entry = await wikiRepo.findById(entryId);
  if (!entry) throw new Error(`Wiki entry not found: ${entryId}`);

  const textToEmbed = `${entry.title}\n\n${entry.summary}\n\n${entry.plain_text || ''}`;
  const { embedding } = await embeddingClient.embedText(textToEmbed);

  const pointId = entry.qdrant_point_id || uuidv4();
  await qdrant.upsertPoints(config.qdrant.collections.wikiEntries, [{
    id: pointId,
    vector: embedding,
    payload: {
      wiki_entry_id: entryId,
      title: entry.title,
      type: entry.type,
      summary: entry.summary,
      product_name: entry.product_name,
      brand: entry.brand,
      category: entry.category,
      status: entry.status,
      confidence: entry.confidence,
      plain_text: (entry.plain_text || '').slice(0, 2000),
    },
  }]);

  await wikiRepo.updateQdrantPointId(entryId, pointId);
  logger.info('Wiki entry indexed', { entryId, pointId });
  return pointId;
}

async function removeFromIndex(entryId) {
  const entry = await wikiRepo.findById(entryId);
  if (entry?.qdrant_point_id) {
    await qdrant.deletePoints(config.qdrant.collections.wikiEntries, [entry.qdrant_point_id]);
    logger.info('Wiki entry removed from index', { entryId });
  }
}

module.exports = { indexWikiEntry, removeFromIndex };
