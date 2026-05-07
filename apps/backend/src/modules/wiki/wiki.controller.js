const wikiService = require('./wiki.service');
const wikiGeneratorService = require('./wikiGenerator.service');

async function listWikiEntries(req, res) {
  const { status, type, category, product, search, limit = 50, offset = 0 } = req.query;
  const result = await wikiService.getWikiEntries({
    status, type, category, product, search,
    limit: parseInt(limit), offset: parseInt(offset),
  });
  res.json(result);
}

async function getReviewQueue(req, res) {
  const { limit = 50, offset = 0 } = req.query;
  const entries = await wikiService.getReviewQueue(parseInt(limit), parseInt(offset));
  res.json({ entries });
}

async function getWikiEntry(req, res) {
  const entry = await wikiService.getWikiEntry(req.params.id);
  const [versions, reviewEvents] = await Promise.all([
    wikiService.getVersionHistory(req.params.id),
    wikiService.getReviewHistory(req.params.id),
  ]);
  res.json({ entry, versions, reviewEvents });
}

async function createWikiEntry(req, res) {
  const entry = await wikiService.createWikiEntry(req.body, req.user?.id);
  res.status(201).json({ entry });
}

async function updateWikiEntry(req, res) {
  const entry = await wikiService.updateWikiEntry(req.params.id, req.body, req.user?.id);
  res.json({ entry });
}

async function approveWikiEntry(req, res) {
  const entry = await wikiService.approveWikiEntry(req.params.id, req.user?.id);
  res.json({ entry });
}

async function rejectWikiEntry(req, res) {
  const { reason } = req.body;
  const entry = await wikiService.rejectWikiEntry(req.params.id, req.user?.id, reason);
  res.json({ entry });
}

async function reindexWikiEntry(req, res) {
  const pointId = await wikiService.reindexWikiEntry(req.params.id);
  res.json({ pointId });
}

async function archiveWikiEntry(req, res) {
  const entry = await wikiService.archiveWikiEntry(req.params.id);
  res.json({ entry });
}

async function deleteWikiEntry(req, res) {
  await wikiService.deleteWikiEntry(req.params.id);
  res.json({ message: 'Wiki entry deleted' });
}

module.exports = {
  listWikiEntries, getReviewQueue, getWikiEntry, createWikiEntry,
  updateWikiEntry, approveWikiEntry, rejectWikiEntry, reindexWikiEntry,
  archiveWikiEntry, deleteWikiEntry,
};
