const { Worker } = require('bullmq');
const { getRedisClient } = require('./redisClient');
const logger = require('../observability/logger');

const QUEUE_NAME = 'ingestion';

let worker = null;

function createWorker(processor) {
  if (worker) return worker;

  worker = new Worker(QUEUE_NAME, processor, {
    connection: getRedisClient(),
    concurrency: 2,
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  });

  worker.on('completed', (job) => {
    logger.info('Job completed', { jobId: job.id, name: job.name });
  });

  worker.on('failed', (job, err) => {
    logger.error('Job failed', { jobId: job?.id, name: job?.name, error: err.message });
  });

  worker.on('error', (err) => {
    logger.error('Worker error', { error: err.message });
  });

  logger.info('Ingestion worker started');
  return worker;
}

module.exports = { createWorker, QUEUE_NAME };
