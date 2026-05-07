const express = require('express');
const { checkConnection } = require('../../infrastructure/database/pool');
const { checkHealth: qdrantHealth } = require('../../infrastructure/vector/qdrantClient');
const { checkHealth: redisHealth } = require('../../infrastructure/queue/redisClient');
const { checkHealth: ollamaHealth } = require('../../modules/ai/ollama.client');

const router = express.Router();

router.get('/', async (req, res) => {
  const [db, qdrant, redis, ollama] = await Promise.allSettled([
    checkConnection(), qdrantHealth(), redisHealth(), ollamaHealth(),
  ]);

  const status = {
    status: 'ok',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
    services: {
      postgresql: db.status === 'fulfilled' && db.value ? 'healthy' : 'error',
      qdrant: qdrant.status === 'fulfilled' && qdrant.value ? 'healthy' : 'error',
      redis: redis.status === 'fulfilled' && redis.value ? 'healthy' : 'error',
      ollama: ollama.status === 'fulfilled' && ollama.value ? 'healthy' : 'error',
    },
  };

  const allHealthy = Object.values(status.services).every((s) => s === 'healthy');
  if (!allHealthy) status.status = 'degraded';

  res.status(allHealthy ? 200 : 503).json(status);
});

module.exports = router;
