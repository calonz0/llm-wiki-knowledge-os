const chatService = require('./chat.service');

async function listSessions(req, res) {
  const sessions = await chatService.listSessions();
  res.json({ sessions });
}

async function createSession(req, res) {
  const session = await chatService.createSession({
    mode: req.body.mode || 'general',
    userId: req.user?.id,
  });
  res.status(201).json({ session });
}

async function getSession(req, res) {
  const data = await chatService.getSession(req.params.id);
  res.json(data);
}

async function sendMessage(req, res) {
  const { sessionId, question, mode } = req.body;
  if (!sessionId || !question) {
    return res.status(400).json({ error: 'sessionId and question are required' });
  }
  const result = await chatService.sendMessage(sessionId, question, mode);
  res.json(result);
}

async function submitFeedback(req, res) {
  const feedback = await chatService.submitFeedback(req.params.id, req.body);
  res.json({ feedback });
}

async function saveAsWiki(req, res) {
  const result = await chatService.saveAsWikiEntry(req.params.id, req.user?.id);
  res.json(result);
}

module.exports = { listSessions, createSession, getSession, sendMessage, submitFeedback, saveAsWiki };
