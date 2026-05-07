const documentService = require('./document.service');
const ingestionService = require('../ingestion/ingestion.service');
const wikiGeneratorService = require('../wiki/wikiGenerator.service');
const logger = require('../../infrastructure/observability/logger');

async function uploadDocument(req, res) {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'No file uploaded' });

  const doc = await documentService.createDocument(file, {
    category: req.body.category,
    uploadedBy: req.user?.id,
  });

  // Queue for processing
  await ingestionService.queueDocument(doc.id);

  res.status(201).json({ document: doc });
}

async function listDocuments(req, res) {
  const { status, category, limit = 50, offset = 0 } = req.query;
  const result = await documentService.getDocuments({
    status, category,
    limit: parseInt(limit), offset: parseInt(offset),
  });
  res.json(result);
}

async function getDocument(req, res) {
  const doc = await documentService.getDocumentById(req.params.id);
  res.json({ document: doc });
}

async function reprocessDocument(req, res) {
  const doc = await documentService.getDocumentById(req.params.id);
  await ingestionService.queueDocument(doc.id, { force: true });
  res.json({ message: 'Document queued for reprocessing', documentId: doc.id });
}

async function generateWikiFromDocument(req, res) {
  const doc = await documentService.getDocumentById(req.params.id);
  const result = await wikiGeneratorService.generateFromDocument(doc.id);
  res.json(result);
}

async function deleteDocument(req, res) {
  await documentService.deleteDocument(req.params.id);
  res.json({ message: 'Document deleted' });
}

module.exports = {
  uploadDocument, listDocuments, getDocument,
  reprocessDocument, generateWikiFromDocument, deleteDocument,
};
