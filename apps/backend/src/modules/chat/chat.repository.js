const { query } = require('../../infrastructure/database/pool');

async function createSession(data) {
  const { rows } = await query(
    `INSERT INTO chat_sessions (title, mode, user_id) VALUES ($1, $2, $3) RETURNING *`,
    [data.title || 'New Chat', data.mode || 'general', data.userId]
  );
  return rows[0];
}

async function findSessionById(id) {
  const { rows } = await query('SELECT * FROM chat_sessions WHERE id = $1', [id]);
  return rows[0] || null;
}

async function listSessions(userId, limit = 50, offset = 0) {
  const { rows } = await query(
    `SELECT * FROM chat_sessions ORDER BY updated_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows;
}

async function updateSessionTitle(id, title) {
  await query(
    'UPDATE chat_sessions SET title = $1, updated_at = NOW() WHERE id = $2',
    [title, id]
  );
}

async function incrementMessageCount(id) {
  await query(
    'UPDATE chat_sessions SET message_count = message_count + 1, updated_at = NOW() WHERE id = $1',
    [id]
  );
}

async function saveMessage(msg) {
  const { rows } = await query(
    `INSERT INTO chat_messages (session_id, role, content, sources, timing_metrics, model_used)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [msg.sessionId, msg.role, msg.content,
     JSON.stringify(msg.sources || []), JSON.stringify(msg.timingMetrics || {}), msg.modelUsed]
  );
  return rows[0];
}

async function getMessages(sessionId) {
  const { rows } = await query(
    'SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC',
    [sessionId]
  );
  return rows;
}

async function findMessageById(id) {
  const { rows } = await query('SELECT * FROM chat_messages WHERE id = $1', [id]);
  return rows[0] || null;
}

async function saveFeedback(data) {
  const { rows } = await query(
    `INSERT INTO feedback_events (message_id, session_id, feedback_type, label, corrected_answer, notes, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [data.messageId, data.sessionId, data.feedbackType, data.label,
     data.correctedAnswer, data.notes, JSON.stringify(data.metadata || {})]
  );
  return rows[0];
}

async function getSessionStats() {
  const { rows } = await query(`
    SELECT COUNT(*) as total_sessions,
      (SELECT COUNT(*) FROM chat_messages) as total_messages
    FROM chat_sessions
  `);
  return rows[0];
}

module.exports = {
  createSession, findSessionById, listSessions, updateSessionTitle,
  incrementMessageCount, saveMessage, getMessages, findMessageById,
  saveFeedback, getSessionStats,
};
