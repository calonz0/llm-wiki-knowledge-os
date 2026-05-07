const { query } = require('../../infrastructure/database/pool');

async function recordEvent(data) {
  await query(
    `INSERT INTO quality_events
       (event_type, message_id, session_id, question, answer, feedback_label,
        retrieval_score, generation_ms, retrieval_ms, total_ms, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [data.eventType, data.messageId, data.sessionId, data.question, data.answer,
     data.feedbackLabel, data.retrievalScore, data.generationMs, data.retrievalMs,
     data.totalMs, JSON.stringify(data.metadata || {})]
  );
}

async function getSummary() {
  const { rows } = await query(`
    SELECT
      COUNT(*) FILTER (WHERE feedback_label = 'helpful') as helpful_count,
      COUNT(*) FILTER (WHERE feedback_label = 'not_helpful') as not_helpful_count,
      COUNT(*) FILTER (WHERE feedback_label = 'wrong_source') as wrong_source_count,
      COUNT(*) FILTER (WHERE feedback_label = 'missing_info') as missing_info_count,
      COUNT(*) FILTER (WHERE feedback_label = 'wrong_answer') as wrong_answer_count,
      ROUND(AVG(retrieval_ms)) as avg_retrieval_ms,
      ROUND(AVG(generation_ms)) as avg_generation_ms,
      ROUND(AVG(total_ms)) as avg_total_ms,
      COUNT(*) FILTER (WHERE event_type = 'chat_answer') as total_answers,
      COUNT(*) FILTER (WHERE event_type = 'feedback') as total_feedback
    FROM quality_events
    WHERE created_at > NOW() - INTERVAL '30 days'
  `);
  return rows[0];
}

async function getEvents(limit = 100, offset = 0) {
  const { rows } = await query(
    `SELECT * FROM quality_events ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows;
}

async function getTopFailedQuestions(limit = 20) {
  const { rows } = await query(
    `SELECT question, COUNT(*) as failure_count,
       array_agg(DISTINCT feedback_label) as labels
     FROM quality_events
     WHERE feedback_label IN ('not_helpful', 'wrong_source', 'missing_info', 'wrong_answer')
       AND question IS NOT NULL
     GROUP BY question
     ORDER BY failure_count DESC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

module.exports = { recordEvent, getSummary, getEvents, getTopFailedQuestions };
