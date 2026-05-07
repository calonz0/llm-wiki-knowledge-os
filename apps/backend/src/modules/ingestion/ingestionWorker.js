const { createWorker } = require('../../infrastructure/queue/worker');
const documentService = require('../documents/document.service');
const graphService = require('../graph/graph.service');
const { query } = require('../../infrastructure/database/pool');
const logger = require('../../infrastructure/observability/logger');

async function processor(job) {
  const { documentId } = job.data;
  logger.info('Processing ingestion job', { jobId: job.id, documentId });

  const start = Date.now();

  try {
    await query(
      `UPDATE ingestion_jobs SET status = 'running', started_at = NOW()
       WHERE bullmq_job_id = $1`,
      [job.id]
    );

    const result = await documentService.processDocument(documentId);

    // Update graph node
    await graphService.upsertNode({
      entityType: 'document',
      entityId: documentId,
      status: 'indexed',
    });

    const elapsed = Date.now() - start;

    await query(
      `UPDATE ingestion_jobs
       SET status = 'completed', completed_at = NOW(), timing_ms = $1, progress = 100
       WHERE bullmq_job_id = $2`,
      [JSON.stringify({ total_ms: elapsed }), job.id]
    );

    return result;
  } catch (err) {
    await query(
      `UPDATE ingestion_jobs
       SET status = 'failed', completed_at = NOW(), error_message = $1
       WHERE bullmq_job_id = $2`,
      [err.message, job.id]
    );
    throw err;
  }
}

function startWorker() {
  return createWorker(processor);
}

module.exports = { startWorker };
