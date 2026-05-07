const { query } = require('../../infrastructure/database/pool');

async function createExample(data) {
  const { rows } = await query(
    `INSERT INTO training_examples
       (source_type, input_question, retrieved_context, original_answer,
        corrected_answer, ideal_answer, feedback_label, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [data.sourceType, data.inputQuestion, data.retrievedContext,
     data.originalAnswer, data.correctedAnswer, data.idealAnswer,
     data.feedbackLabel, JSON.stringify(data.metadata || {})]
  );
  return rows[0];
}

async function findAll(filters = {}) {
  const conditions = ['1=1'];
  const values = [];
  let idx = 1;

  if (filters.sourceType) {
    conditions.push(`source_type = $${idx++}`);
    values.push(filters.sourceType);
  }
  if (filters.feedbackLabel) {
    conditions.push(`feedback_label = $${idx++}`);
    values.push(filters.feedbackLabel);
  }

  const { rows } = await query(
    `SELECT * FROM training_examples
     WHERE ${conditions.join(' AND ')}
     ORDER BY created_at DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    [...values, filters.limit || 100, filters.offset || 0]
  );
  return rows;
}

async function count() {
  const { rows } = await query('SELECT COUNT(*) as total FROM training_examples');
  return parseInt(rows[0].total, 10);
}

async function createDataset(data) {
  const { rows } = await query(
    `INSERT INTO training_datasets (name, description, format, status)
     VALUES ($1,$2,$3,'pending') RETURNING *`,
    [data.name, data.description, data.format]
  );
  return rows[0];
}

async function updateDataset(id, fields) {
  const keys = Object.keys(fields);
  const values = Object.values(fields);
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
  const { rows } = await query(
    `UPDATE training_datasets SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`,
    [...values, id]
  );
  return rows[0];
}

async function listDatasets() {
  const { rows } = await query(
    'SELECT * FROM training_datasets ORDER BY created_at DESC'
  );
  return rows;
}

async function findDatasetById(id) {
  const { rows } = await query('SELECT * FROM training_datasets WHERE id = $1', [id]);
  return rows[0] || null;
}

module.exports = {
  createExample, findAll, count,
  createDataset, updateDataset, listDatasets, findDatasetById,
};
