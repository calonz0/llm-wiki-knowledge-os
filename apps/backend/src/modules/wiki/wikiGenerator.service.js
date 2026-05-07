const { v4: uuidv4 } = require('uuid');
const documentRepo = require('../documents/document.repository');
const wikiRepo = require('./wiki.repository');
const llmClient = require('../ai/llm.client');
const graphService = require('../graph/graph.service');
const config = require('../../config');
const logger = require('../../infrastructure/observability/logger');
const { createTimer } = require('../../infrastructure/observability/timing');

const WIKI_GENERATION_SYSTEM_PROMPT = `You are generating structured LLM Wiki entries for an internal electronics retail knowledge base.

Use only the provided source text. Do not invent product details, warranty terms, compatibility information, prices or procedures.

Extract useful knowledge entries for customer service, sales and technical support.

Allowed entry types: product_profile, technical_spec_summary, troubleshooting_guide, faq_entry, compatibility_note, warranty_policy, return_policy, customer_service_script, known_issue, setup_guide, internal_procedure, sales_recommendation, comparison_guide.

Return valid JSON only. Return an array of entries. If there is no useful information, return [].

Each entry must include:
- type (string, one of the allowed types)
- title (string)
- product_name (string or null)
- brand (string or null)
- category (string or null)
- summary (string)
- structured_content (object with relevant fields)
- plain_text (string, readable version)
- confidence (number 0.0-1.0)
- source_excerpts (array of short strings from the source text)`;

async function generateFromDocument(documentId) {
  const timer = createTimer();
  const doc = await documentRepo.findById(documentId);
  if (!doc) throw new Error(`Document not found: ${documentId}`);

  const chunks = await documentRepo.getChunksByDocument(documentId);
  if (chunks.length === 0) {
    throw new Error('No chunks found. Process document first.');
  }

  logger.info('Starting wiki generation', { documentId, chunks: chunks.length });

  // Process in batches of 3 chunks to stay within context window
  const batchSize = 3;
  const allEntries = [];
  const errors = [];

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const sourceText = batch.map((c) => c.content).join('\n\n---\n\n');

    try {
      const batchEntries = await generateBatch(sourceText, documentId, batch);
      allEntries.push(...batchEntries);
      logger.info('Batch processed', { batch: Math.floor(i / batchSize) + 1, entries: batchEntries.length });
    } catch (err) {
      logger.error('Batch generation error', { batch: i / batchSize, error: err.message });
      errors.push({ batch: i / batchSize, error: err.message });
    }
  }

  const elapsed = timer.elapsed();
  logger.info('Wiki generation complete', {
    documentId,
    totalEntries: allEntries.length,
    elapsed_ms: elapsed,
  });

  return {
    entries_created: allEntries.length,
    wiki_generation_ms: elapsed,
    errors: errors.length,
    entries: allEntries,
  };
}

async function generateBatch(sourceText, documentId, chunks) {
  const prompt = `${WIKI_GENERATION_SYSTEM_PROMPT}\n\nSource text:\n${sourceText}`;

  const { text } = await llmClient.generateJSON(prompt);

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Try to extract JSON array from the text
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return [];
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(parsed)) return [];

  const saved = [];
  for (const raw of parsed) {
    if (!raw.type || !raw.title) continue;

    try {
      const entry = await wikiRepo.create({
        type: raw.type,
        title: raw.title,
        summary: raw.summary || '',
        content: raw.structured_content || {},
        plainText: raw.plain_text || '',
        productName: raw.product_name || null,
        brand: raw.brand || null,
        category: raw.category || null,
        confidence: Math.min(1.0, Math.max(0.0, raw.confidence || 0.7)),
        status: 'needs_review',
        createdBy: null,
      });

      // Save source references
      const sources = (raw.source_excerpts || []).map((text) => ({
        documentId,
        sourceText: text,
        relevanceScore: raw.confidence || 0.7,
      }));
      await wikiRepo.saveSources(entry.id, sources);

      // Review event
      await wikiRepo.logReviewEvent(entry.id, 'generated', null, 'Auto-generated from document', null, 'needs_review');

      // Graph nodes
      await graphService.upsertNode({
        entityType: 'wiki_entry',
        entityId: entry.id,
        label: entry.title,
        category: entry.category,
        status: 'needs_review',
      });

      await graphService.upsertNode({
        entityType: 'document',
        entityId: documentId,
        label: documentId,
        status: 'indexed',
      });

      await graphService.upsertEdge({
        sourceType: 'wiki_entry',
        sourceId: entry.id,
        targetType: 'document',
        targetId: documentId,
        relationship: 'derived_from',
      });

      saved.push(entry);
    } catch (err) {
      logger.error('Failed to save wiki entry', { error: err.message, title: raw.title });
    }
  }

  return saved;
}

module.exports = { generateFromDocument };
