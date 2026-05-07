const qdrant = require('./qdrantClient');
const config = require('../../config');
const logger = require('../observability/logger');

const EMBEDDING_DIM = 768; // nomic-embed-text default

async function ensureCollections() {
  const collections = [
    config.qdrant.collections.rawChunks,
    config.qdrant.collections.wikiEntries,
  ];

  for (const name of collections) {
    const exists = await qdrant.collectionExists(name);
    if (!exists) {
      logger.info(`Creating Qdrant collection: ${name}`);
      await qdrant.createCollection(name, EMBEDDING_DIM, 'Cosine');
      logger.info(`Collection created: ${name}`);
    } else {
      logger.debug(`Collection already exists: ${name}`);
    }
  }
}

module.exports = { ensureCollections, EMBEDDING_DIM };
