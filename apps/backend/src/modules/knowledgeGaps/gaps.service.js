const { query } = require('../../infrastructure/database/pool');
const graphService = require('../graph/graph.service');

async function recordGap(data) {
  const { rows } = await query(
    `INSERT INTO knowledge_gaps (question, session_id, message_id, retrieval_score, suggested_action)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [data.question, data.sessionId, data.messageId, data.retrievalScore, 'review_or_upload']
  );

  const gap = rows[0];

  // Graph node for gap
  await graphService.upsertNode({
    entityType: 'knowledge_gap',
    entityId: gap.id,
    label: gap.question.slice(0, 80),
    status: 'open',
  });

  return gap;
}

async function listGaps(filters = {}) {
  const conditions = ['1=1'];
  const values = [];
  let idx = 1;

  if (filters.status) {
    conditions.push(`status = $${idx++}`);
    values.push(filters.status);
  }

  const { rows } = await query(
    `SELECT * FROM knowledge_gaps
     WHERE ${conditions.join(' AND ')}
     ORDER BY created_at DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    [...values, filters.limit || 50, filters.offset || 0]
  );
  return rows;
}

async function getGapById(id) {
  const { rows } = await query('SELECT * FROM knowledge_gaps WHERE id = $1', [id]);
  return rows[0] || null;
}

async function updateGap(id, fields) {
  const keys = Object.keys(fields);
  const values = Object.values(fields);
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
  const { rows } = await query(
    `UPDATE knowledge_gaps SET ${setClause}, updated_at = NOW() WHERE id = $${keys.length + 1} RETURNING *`,
    [...values, id]
  );
  return rows[0] || null;
}

async function resolveGap(id, userId) {
  const { rows } = await query(
    `UPDATE knowledge_gaps
     SET status = 'resolved', resolved_at = NOW(), resolved_by = $1, updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [userId, id]
  );
  return rows[0] || null;
}

async function getCount() {
  const { rows } = await query(
    "SELECT COUNT(*) as total FROM knowledge_gaps WHERE status = 'open'"
  );
  return parseInt(rows[0].total, 10);
}

module.exports = { recordGap, listGaps, getGapById, updateGap, resolveGap, getCount };
