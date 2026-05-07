const { query } = require('../../infrastructure/database/pool');

async function create(doc) {
  const { rows } = await query(
    `INSERT INTO documents (original_filename, stored_filename, mime_type, file_size, status, category, version, uploaded_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [doc.originalFilename, doc.storedFilename, doc.mimeType, doc.fileSize,
     doc.status || 'uploaded', doc.category, doc.version || '1.0', doc.uploadedBy]
  );
  return rows[0];
}

async function findById(id) {
  const { rows } = await query('SELECT * FROM documents WHERE id = $1', [id]);
  return rows[0] || null;
}

async function findAll(filters = {}) {
  const conditions = ['1=1'];
  const values = [];
  let idx = 1;

  if (filters.status) {
    conditions.push(`status = $${idx++}`);
    values.push(filters.status);
  }
  if (filters.category) {
    conditions.push(`category = $${idx++}`);
    values.push(filters.category);
  }

  const { rows } = await query(
    `SELECT d.*,
       (SELECT COUNT(*) FROM document_chunks WHERE document_id = d.id) as chunk_count
     FROM documents d
     WHERE ${conditions.join(' AND ')}
     ORDER BY created_at DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    [...values, filters.limit || 50, filters.offset || 0]
  );
  return rows;
}

async function count(filters = {}) {
  const conditions = ['1=1'];
  const values = [];
  let idx = 1;

  if (filters.status) {
    conditions.push(`status = $${idx++}`);
    values.push(filters.status);
  }

  const { rows } = await query(
    `SELECT COUNT(*) as total FROM documents WHERE ${conditions.join(' AND ')}`,
    values
  );
  return parseInt(rows[0].total, 10);
}

async function updateStatus(id, status, errorMessage = null) {
  const { rows } = await query(
    'UPDATE documents SET status = $1, error_message = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
    [status, errorMessage, id]
  );
  return rows[0] || null;
}

async function update(id, fields) {
  const keys = Object.keys(fields);
  const values = Object.values(fields);
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');

  const { rows } = await query(
    `UPDATE documents SET ${setClause}, updated_at = NOW() WHERE id = $${keys.length + 1} RETURNING *`,
    [...values, id]
  );
  return rows[0] || null;
}

async function deleteById(id) {
  await query('DELETE FROM documents WHERE id = $1', [id]);
}

async function saveChunks(documentId, chunks) {
  await query('DELETE FROM document_chunks WHERE document_id = $1', [documentId]);
  for (let i = 0; i < chunks.length; i++) {
    await query(
      'INSERT INTO document_chunks (document_id, chunk_index, content, token_count) VALUES ($1, $2, $3, $4)',
      [documentId, i, chunks[i], chunks[i].split(/\s+/).length]
    );
  }
}

async function updateChunkQdrantId(chunkId, qdrantPointId) {
  await query(
    'UPDATE document_chunks SET qdrant_point_id = $1 WHERE id = $2',
    [qdrantPointId, chunkId]
  );
}

async function getChunksByDocument(documentId) {
  const { rows } = await query(
    'SELECT * FROM document_chunks WHERE document_id = $1 ORDER BY chunk_index',
    [documentId]
  );
  return rows;
}

async function getStats() {
  const { rows } = await query(`
    SELECT
      COUNT(*) as total,
      COUNT(*) FILTER (WHERE status = 'indexed') as indexed,
      COUNT(*) FILTER (WHERE status = 'failed') as failed,
      COUNT(*) FILTER (WHERE status IN ('uploaded','queued','processing','parsed','chunked','embedded')) as processing
    FROM documents
  `);
  return rows[0];
}

module.exports = {
  create, findById, findAll, count, updateStatus, update,
  deleteById, saveChunks, updateChunkQdrantId, getChunksByDocument, getStats,
};
