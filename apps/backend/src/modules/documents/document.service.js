const path = require('path');
const { v4: uuidv4 } = require('uuid');
const documentRepo = require('./document.repository');
const { parseDocument } = require('./documentParser');
const { splitIntoChunks } = require('./chunker');
const embeddingClient = require('../ai/embedding.client');
const qdrant = require('../../infrastructure/vector/qdrantClient');
const fileStorage = require('../../infrastructure/storage/fileStorage');
const config = require('../../config');
const logger = require('../../infrastructure/observability/logger');
const { createTimer } = require('../../infrastructure/observability/timing');

async function createDocument(file, metadata = {}) {
  const doc = await documentRepo.create({
    originalFilename: file.originalname,
    storedFilename: file.filename,
    mimeType: file.mimetype,
    fileSize: file.size,
    category: metadata.category,
    uploadedBy: metadata.uploadedBy,
  });

  logger.info('Document created', { docId: doc.id, filename: file.originalname });
  return doc;
}

async function getDocuments(filters) {
  const [docs, total] = await Promise.all([
    documentRepo.findAll(filters),
    documentRepo.count(filters),
  ]);
  return { documents: docs, total };
}

async function getDocumentById(id) {
  const doc = await documentRepo.findById(id);
  if (!doc) throw new Error(`Document not found: ${id}`);
  return doc;
}

async function processDocument(documentId) {
  const timer = createTimer();
  const doc = await documentRepo.findById(documentId);
  if (!doc) throw new Error(`Document not found: ${documentId}`);

  try {
    await documentRepo.updateStatus(documentId, 'processing');

    const filePath = fileStorage.getUploadPath(doc.stored_filename);

    // Parse
    logger.info('Parsing document', { documentId });
    await documentRepo.updateStatus(documentId, 'parsing');
    const parsed = await parseDocument(filePath, doc.mime_type);

    await documentRepo.update(documentId, {
      word_count: parsed.wordCount,
      page_count: parsed.pageCount,
    });

    // Chunk
    logger.info('Chunking document', { documentId });
    await documentRepo.updateStatus(documentId, 'chunked');
    const chunks = splitIntoChunks(parsed.text);
    await documentRepo.saveChunks(documentId, chunks);

    // Embed and index
    logger.info('Embedding chunks', { documentId, chunkCount: chunks.length });
    await documentRepo.updateStatus(documentId, 'embedded');

    const chunkDocs = await documentRepo.getChunksByDocument(documentId);
    const points = [];

    for (const chunk of chunkDocs) {
      const { embedding } = await embeddingClient.embedText(chunk.content);
      const pointId = uuidv4();
      points.push({
        id: pointId,
        vector: embedding,
        payload: {
          document_id: documentId,
          chunk_id: chunk.id,
          chunk_index: chunk.chunk_index,
          text: chunk.content,
          filename: doc.original_filename,
          category: doc.category,
        },
      });

      await documentRepo.updateChunkQdrantId(chunk.id, pointId);
    }

    if (points.length > 0) {
      await qdrant.upsertPoints(config.qdrant.collections.rawChunks, points);
    }

    const elapsed = timer.elapsed();
    await documentRepo.updateStatus(documentId, 'indexed');
    logger.info('Document processed successfully', { documentId, elapsed_ms: elapsed, chunks: chunks.length });

    return { success: true, chunks: chunks.length, elapsed_ms: elapsed };
  } catch (err) {
    logger.error('Document processing failed', { documentId, error: err.message });
    await documentRepo.updateStatus(documentId, 'failed', err.message);
    throw err;
  }
}

async function deleteDocument(id) {
  const doc = await documentRepo.findById(id);
  if (!doc) throw new Error(`Document not found: ${id}`);

  const filePath = fileStorage.getUploadPath(doc.stored_filename);
  fileStorage.deleteFile(filePath);
  await documentRepo.deleteById(id);

  logger.info('Document deleted', { id });
}

async function getStats() {
  return documentRepo.getStats();
}

module.exports = {
  createDocument,
  getDocuments,
  getDocumentById,
  processDocument,
  deleteDocument,
  getStats,
};
