require('dotenv').config();
const app = require('./app');
const config = require('./config');
const logger = require('./infrastructure/observability/logger');
const { ensureCollections } = require('./infrastructure/vector/collections');
const { startWorker } = require('./modules/ingestion/ingestionWorker');

const fs = require('fs');
const path = require('path');

// Ensure storage directories
['./storage/uploads', './storage/processed', './storage/datasets', './storage/exports', './logs'].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

async function bootstrap() {
  try {
    logger.info('Initializing LLM Wiki Knowledge OS...');

    // Ensure Qdrant collections
    await ensureCollections();
    logger.info('Qdrant collections ready');

    // Start BullMQ worker
    startWorker();
    logger.info('Ingestion worker started');

    // Start HTTP server
    const server = app.listen(config.port, () => {
      logger.info(`Server running on http://localhost:${config.port}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      logger.info(`LLM Model: ${config.ollama.llmModel}`);
      logger.info(`Embedding Model: ${config.ollama.embeddingModel}`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received. Shutting down...`);
      server.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (err) {
    logger.error('Bootstrap failed', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

bootstrap();
