const { Queue } = require('bullmq');
const { getRedisClient } = require('../../infrastructure/queue/redisClient');
const { query } = require('../../infrastructure/database/pool');
const { QUEUE_NAME } = require('../../infrastructure/queue/worker');
const logger = require('../../infrastructure/observability/logger');

let ingestionQueue = null;

function getQueue() {
  if (!ingestionQueue) {
    ingestionQueue = new Queue(QUEUE_NAME, {
      connection: getRedisClient(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 50 },
      },
    });
  }
  return ingestionQueue;
}

async function queueDocument(documentId, options = {}) {
  const queue = getQueue();

  const job = await queue.add('process-document', { documentId, options }, {
    jobId: `doc-${documentId}-${Date.now()}`,
  });

  await query(
    `INSERT INTO ingestion_jobs (document_id, job_type, status, bullmq_job_id)
     VALUES ($1, 'full_ingestion', 'queued', $2)`,
    [documentId, job.id]
  );

  logger.info('Document queued for ingestion', { documentId, jobId: job.id });
  return job;
}

async function getQueueStats() {
  const queue = getQueue();
  const [waiting, active, completed, failed] = await Promise.all([
    queue.getWaitingCount(),
    queue.getActiveCount(),
    queue.getCompletedCount(),
    queue.getFailedCount(),
  ]);
  return { waiting, active, completed, failed };
}

module.exports = { queueDocument, getQueueStats, getQueue };
