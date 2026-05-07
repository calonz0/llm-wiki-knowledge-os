const { query } = require('../../infrastructure/database/pool');

async function create(entry) {
  const { rows } = await query(
    `INSERT INTO wiki_entries
       (type, title, summary, content, plain_text, product_name, brand, category,
        status, confidence, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [entry.type, entry.title, entry.summary, JSON.stringify(entry.content || {}),
     entry.plainText, entry.productName, entry.brand, entry.category,
     entry.status || 'draft', entry.confidence || 0.0, entry.createdBy]
  );
  return rows[0];
}

async function findById(id) {
  const { rows } = await query(
    `SELECT w.*,
       json_agg(DISTINCT jsonb_build_object(
         'id', wes.id, 'document_id', wes.document_id,
         'source_text', wes.source_text, 'relevance_score', wes.relevance_score
       )) FILTER (WHERE wes.id IS NOT NULL) as sources
     FROM wiki_entries w
     LEFT JOIN wiki_entry_sources wes ON wes.wiki_entry_id = w.id
     WHERE w.id = $1
     GROUP BY w.id`,
    [id]
  );
  return rows[0] || null;
}

async function findAll(filters = {}) {
  const conditions = ['1=1'];
  const values = [];
  let idx = 1;

  if (filters.status) {
    conditions.push(`w.status = $${idx++}`);
    values.push(filters.status);
  }
  if (filters.type) {
    conditions.push(`w.type = $${idx++}`);
    values.push(filters.type);
  }
  if (filters.category) {
    conditions.push(`w.category = $${idx++}`);
    values.push(filters.category);
  }
  if (filters.product) {
    conditions.push(`w.product_name ILIKE $${idx++}`);
    values.push(`%${filters.product}%`);
  }
  if (filters.search) {
    conditions.push(`(w.title ILIKE $${idx} OR w.plain_text ILIKE $${idx})`);
    values.push(`%${filters.search}%`);
    idx++;
  }

  const { rows } = await query(
    `SELECT w.* FROM wiki_entries w
     WHERE ${conditions.join(' AND ')}
     ORDER BY w.created_at DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    [...values, filters.limit || 50, filters.offset || 0]
  );
  return rows;
}

async function count(filters = {}) {
  const conditions = ['1=1'];
  const values = [];
  let idx = 1;

  if (filters.status) { conditions.push(`status = $${idx++}`); values.push(filters.status); }
  if (filters.type) { conditions.push(`type = $${idx++}`); values.push(filters.type); }

  const { rows } = await query(
    `SELECT COUNT(*) as total FROM wiki_entries WHERE ${conditions.join(' AND ')}`,
    values
  );
  return parseInt(rows[0].total, 10);
}

async function update(id, fields) {
  const keys = Object.keys(fields).filter(k => fields[k] !== undefined);
  if (keys.length === 0) return findById(id);
  const values = keys.map(k => fields[k]);
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');

  const { rows } = await query(
    `UPDATE wiki_entries SET ${setClause}, updated_at = NOW() WHERE id = $${keys.length + 1} RETURNING *`,
    [...values, id]
  );
  return rows[0] || null;
}

async function approve(id, reviewerId) {
  const { rows } = await query(
    `UPDATE wiki_entries
     SET status = 'approved', reviewed_by = $1, approved_at = NOW(), updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [reviewerId, id]
  );
  return rows[0] || null;
}

async function reject(id, reviewerId, reason) {
  const { rows } = await query(
    `UPDATE wiki_entries
     SET status = 'rejected', reviewed_by = $1, updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [reviewerId, id]
  );
  if (rows[0]) {
    await logReviewEvent(id, 'rejected', reviewerId, reason, 'needs_review', 'rejected');
  }
  return rows[0] || null;
}

async function saveVersion(wikiEntryId, version, contentSnapshot, changedBy, note) {
  await query(
    `INSERT INTO wiki_entry_versions (wiki_entry_id, version, content_snapshot, changed_by, change_note)
     VALUES ($1,$2,$3,$4,$5)`,
    [wikiEntryId, version, JSON.stringify(contentSnapshot), changedBy, note]
  );
}

async function getVersions(wikiEntryId) {
  const { rows } = await query(
    'SELECT * FROM wiki_entry_versions WHERE wiki_entry_id = $1 ORDER BY version DESC',
    [wikiEntryId]
  );
  return rows;
}

async function logReviewEvent(wikiEntryId, eventType, reviewerId, notes, prevStatus, newStatus) {
  await query(
    `INSERT INTO wiki_review_events (wiki_entry_id, event_type, reviewer_id, notes, previous_status, new_status)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [wikiEntryId, eventType, reviewerId, notes, prevStatus, newStatus]
  );
}

async function getReviewEvents(wikiEntryId) {
  const { rows } = await query(
    'SELECT * FROM wiki_review_events WHERE wiki_entry_id = $1 ORDER BY created_at DESC',
    [wikiEntryId]
  );
  return rows;
}

async function saveSources(wikiEntryId, sources) {
  await query('DELETE FROM wiki_entry_sources WHERE wiki_entry_id = $1', [wikiEntryId]);
  for (const src of sources) {
    await query(
      `INSERT INTO wiki_entry_sources (wiki_entry_id, document_id, chunk_id, source_text, relevance_score)
       VALUES ($1,$2,$3,$4,$5)`,
      [wikiEntryId, src.documentId, src.chunkId, src.sourceText, src.relevanceScore || 0]
    );
  }
}

async function getReviewQueue(limit = 50, offset = 0) {
  const { rows } = await query(
    `SELECT * FROM wiki_entries WHERE status = 'needs_review' ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows;
}

async function getStats() {
  const { rows } = await query(`
    SELECT
      COUNT(*) as total,
      COUNT(*) FILTER (WHERE status = 'approved') as approved,
      COUNT(*) FILTER (WHERE status = 'needs_review') as pending_review,
      COUNT(*) FILTER (WHERE status = 'draft') as draft,
      COUNT(*) FILTER (WHERE status = 'rejected') as rejected
    FROM wiki_entries
  `);
  return rows[0];
}

async function deleteById(id) {
  await query('DELETE FROM wiki_entries WHERE id = $1', [id]);
}

async function updateQdrantPointId(id, pointId) {
  await query(
    'UPDATE wiki_entries SET qdrant_point_id = $1, updated_at = NOW() WHERE id = $2',
    [pointId, id]
  );
}

module.exports = {
  create, findById, findAll, count, update, approve, reject,
  saveVersion, getVersions, logReviewEvent, getReviewEvents,
  saveSources, getReviewQueue, getStats, deleteById, updateQdrantPointId,
};
