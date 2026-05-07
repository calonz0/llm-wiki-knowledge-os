const graphRepo = require('./graph.repository');
const { query } = require('../../infrastructure/database/pool');
const logger = require('../../infrastructure/observability/logger');

async function upsertNode(data) {
  try {
    return graphRepo.upsertNode(data);
  } catch (err) {
    logger.error('Graph upsert node error', { error: err.message });
  }
}

async function upsertEdge(data) {
  try {
    // Ensure both nodes exist first
    if (data.sourceId) {
      await graphRepo.upsertNode({
        entityType: data.sourceType,
        entityId: data.sourceId,
        label: data.sourceLabel || data.sourceId,
        status: 'active',
      });
    }
    if (data.targetId) {
      await graphRepo.upsertNode({
        entityType: data.targetType,
        entityId: data.targetId,
        label: data.targetLabel || data.targetId,
        status: 'active',
      });
    }
    return graphRepo.upsertEdge(data);
  } catch (err) {
    logger.error('Graph upsert edge error', { error: err.message });
  }
}

async function getGraphData(filters = {}) {
  const [nodes, edges] = await Promise.all([
    graphRepo.getAllNodes(filters),
    graphRepo.getAllEdges(),
  ]);

  // Map to Cytoscape.js format
  const elements = [
    ...nodes.map((n) => ({
      data: {
        id: n.id,
        entityType: n.entity_type,
        entityId: n.entity_id,
        label: n.label.slice(0, 50),
        category: n.category,
        status: n.status,
        createdAt: n.created_at,
        metadata: n.metadata,
      },
    })),
    ...edges.map((e) => ({
      data: {
        id: e.id,
        source: e.source_node_id,
        target: e.target_node_id,
        relationship: e.relationship_type,
        weight: e.weight,
      },
    })),
  ];

  return elements;
}

async function getNodeDetail(id) {
  const [node, connections] = await Promise.all([
    graphRepo.getNodeById(id),
    graphRepo.getNodeConnections(id),
  ]);
  return { node, connections };
}

async function getStats() {
  return graphRepo.getStats();
}

async function rebuildGraph() {
  logger.info('Rebuilding knowledge graph from scratch');
  await graphRepo.rebuildFromScratch();

  // Rebuild from documents
  const { rows: docs } = await query("SELECT id, original_filename, status, category FROM documents WHERE status != 'archived'");
  for (const doc of docs) {
    await graphRepo.upsertNode({
      entityType: 'document',
      entityId: doc.id,
      label: doc.original_filename,
      category: doc.category,
      status: doc.status,
    });
  }

  // Rebuild from wiki entries
  const { rows: entries } = await query("SELECT id, title, type, category, status, product_name FROM wiki_entries WHERE status != 'archived'");
  for (const entry of entries) {
    await graphRepo.upsertNode({
      entityType: 'wiki_entry',
      entityId: entry.id,
      label: entry.title,
      category: entry.category,
      status: entry.status,
    });
  }

  // Rebuild wiki -> document edges
  const { rows: sources } = await query(`
    SELECT wes.wiki_entry_id, wes.document_id
    FROM wiki_entry_sources wes
    WHERE wes.document_id IS NOT NULL
  `);
  for (const src of sources) {
    await graphRepo.upsertEdge({
      sourceType: 'wiki_entry',
      sourceId: src.wiki_entry_id,
      targetType: 'document',
      targetId: src.document_id,
      relationship: 'derived_from',
    });
  }

  // Rebuild knowledge gaps
  const { rows: gaps } = await query("SELECT id, question, category FROM knowledge_gaps WHERE status = 'open'");
  for (const gap of gaps) {
    await graphRepo.upsertNode({
      entityType: 'knowledge_gap',
      entityId: gap.id,
      label: gap.question.slice(0, 80),
      category: gap.category,
      status: 'open',
    });
  }

  const stats = await graphRepo.getStats();
  logger.info('Graph rebuilt', stats);
  return stats;
}

module.exports = { upsertNode, upsertEdge, getGraphData, getNodeDetail, getStats, rebuildGraph };
