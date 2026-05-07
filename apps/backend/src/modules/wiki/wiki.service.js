const wikiRepo = require('./wiki.repository');
const wikiIndexer = require('./wikiIndexer.service');
const graphService = require('../graph/graph.service');
const logger = require('../../infrastructure/observability/logger');

async function getWikiEntries(filters) {
  const [entries, total] = await Promise.all([
    wikiRepo.findAll(filters),
    wikiRepo.count(filters),
  ]);
  return { entries, total };
}

async function getWikiEntry(id) {
  const entry = await wikiRepo.findById(id);
  if (!entry) throw new Error(`Wiki entry not found: ${id}`);
  return entry;
}

async function createWikiEntry(data, userId) {
  const entry = await wikiRepo.create({ ...data, createdBy: userId, status: 'draft' });
  await wikiRepo.logReviewEvent(entry.id, 'created', userId, 'Manually created', null, 'draft');

  await graphService.upsertNode({
    entityType: 'wiki_entry',
    entityId: entry.id,
    label: entry.title,
    category: entry.category,
    status: 'draft',
  });

  return entry;
}

async function updateWikiEntry(id, data, userId) {
  const existing = await wikiRepo.findById(id);
  if (!existing) throw new Error(`Wiki entry not found: ${id}`);

  // Save version snapshot
  await wikiRepo.saveVersion(id, existing.version, existing, userId, 'Manual edit');

  const updated = await wikiRepo.update(id, {
    title: data.title,
    summary: data.summary,
    content: data.content ? JSON.stringify(data.content) : undefined,
    plain_text: data.plainText,
    type: data.type,
    product_name: data.productName,
    brand: data.brand,
    category: data.category,
    confidence: data.confidence,
    version: existing.version + 1,
    status: data.status || existing.status,
  });

  await wikiRepo.logReviewEvent(id, 'edited', userId, 'Entry edited', existing.status, updated.status);

  // Re-index if approved
  if (updated.status === 'approved') {
    await wikiIndexer.indexWikiEntry(id);
  }

  return updated;
}

async function approveWikiEntry(id, userId) {
  const existing = await wikiRepo.findById(id);
  if (!existing) throw new Error(`Wiki entry not found: ${id}`);

  const approved = await wikiRepo.approve(id, userId);
  await wikiRepo.logReviewEvent(id, 'approved', userId, null, existing.status, 'approved');

  // Index in Qdrant
  await wikiIndexer.indexWikiEntry(id);

  // Update graph
  await graphService.upsertNode({
    entityType: 'wiki_entry',
    entityId: id,
    label: approved.title,
    category: approved.category,
    status: 'approved',
  });

  logger.info('Wiki entry approved', { id, userId });
  return approved;
}

async function rejectWikiEntry(id, userId, reason) {
  const existing = await wikiRepo.findById(id);
  if (!existing) throw new Error(`Wiki entry not found: ${id}`);

  const rejected = await wikiRepo.reject(id, userId, reason);

  // Remove from index if it was indexed
  await wikiIndexer.removeFromIndex(id);

  logger.info('Wiki entry rejected', { id, userId });
  return rejected;
}

async function reindexWikiEntry(id) {
  return wikiIndexer.indexWikiEntry(id);
}

async function archiveWikiEntry(id) {
  const updated = await wikiRepo.update(id, { status: 'archived' });
  await wikiIndexer.removeFromIndex(id);
  return updated;
}

async function deleteWikiEntry(id) {
  await wikiIndexer.removeFromIndex(id);
  await wikiRepo.deleteById(id);
}

async function getReviewQueue(limit, offset) {
  return wikiRepo.getReviewQueue(limit, offset);
}

async function getStats() {
  return wikiRepo.getStats();
}

async function getVersionHistory(id) {
  return wikiRepo.getVersions(id);
}

async function getReviewHistory(id) {
  return wikiRepo.getReviewEvents(id);
}

module.exports = {
  getWikiEntries, getWikiEntry, createWikiEntry, updateWikiEntry,
  approveWikiEntry, rejectWikiEntry, reindexWikiEntry, archiveWikiEntry,
  deleteWikiEntry, getReviewQueue, getStats, getVersionHistory, getReviewHistory,
};
