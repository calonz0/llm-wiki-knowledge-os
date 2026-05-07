const { Pool } = require('pg');
const config = require('../../config');
const logger = require('../observability/logger');

const pool = new Pool({
  connectionString: config.database.url,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', { error: err.message });
});

pool.on('connect', () => {
  logger.debug('New PostgreSQL client connected');
});

async function query(text, params) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug('SQL query executed', { duration_ms: duration, rows: result.rowCount });
    return result;
  } catch (err) {
    logger.error('SQL query error', { error: err.message, query: text });
    throw err;
  }
}

async function getClient() {
  return pool.connect();
}

async function checkConnection() {
  try {
    const result = await query('SELECT 1 as alive');
    return result.rows[0].alive === 1;
  } catch {
    return false;
  }
}

module.exports = { pool, query, getClient, checkConnection };
