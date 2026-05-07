const qualityService = require('./quality.service');

async function getSummary(req, res) {
  const summary = await qualityService.getSummary();
  const topFailed = await qualityService.getTopFailedQuestions(10);
  res.json({ summary, top_failed_questions: topFailed });
}

async function getEvents(req, res) {
  const { limit = 100, offset = 0 } = req.query;
  const events = await qualityService.getEvents(parseInt(limit), parseInt(offset));
  res.json({ events });
}

module.exports = { getSummary, getEvents };
