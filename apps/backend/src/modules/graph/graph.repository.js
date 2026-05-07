const { query } = require('../../infrastructure/database/pool');

async function upsertNode(node) {
  const { rows } = await query(
    `INSERT INTO knowledge_graph_nodes (entity_type, entity_id, label, category, status, metadata)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (entity_type, entity_id) DO UPDATE SET
       label = EXCLUDED.label,
       category = COALESCE(EXCLUDED.category, knowledge_graph_nodes.category),
       status = COALESCE(EXCLUDED.status, knowledge_graph_nodes.status),
       metadata = COALESCE(EXCLUDED.metadata, knowledge_graph_nodes.metadata),
       updated_at = NOW()
     RETURNING *`,
    [node.entityType, node.entityId, node.label, node.category,
     node.status, JSON.stringify(node.metadata || {})]
  );
  return rows[0];
}

async function upsertEdge(edge) {
  const sourceNode = await findNodeByEntity(edge.sourceType, edge.sourceId);
  const targetNode = await findNodeByEntity(edge.targetType, edge.targetId);

  if (!sourceNode || !targetNode) return null;

  const { rows } = await query(
    `INSERT INTO knowledge_graph_edges (source_node_id, target_node_id, relationship_type, weight, metadata)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (source_node_id, target_node_id, relationship_type) DO UPDATE SET
       weight = EXCLUDED.weight,
       metadata = COALESCE(EXCLUDED.metadata, knowledge_graph_edges.metadata)
     RETURNING *`,
    [sourceNode.id, targetNode.id, edge.relationship, edge.weight || 1.0, JSON.stringify(edge.metadata || {})]
  );
  return rows[0];
}

async function findNodeByEntity(entityType, entityId) {
  const { rows } = await query(
    'SELECT * FROM knowledge_graph_nodes WHERE entity_type = $1 AND entity_id = $2',
    [entityType, entityId]
  );
  return rows[0] || null;
}

async function getAllNodes(filters = {}) {
  const conditions = ['1=1'];
  const values = [];
  let idx = 1;

  if (filters.entityType) {
    conditions.push(`entity_type = $${idx++}`);
    values.push(filters.entityType);
  }
  if (filters.category) {
    conditions.push(`category = $${idx++}`);
    values.push(filters.category);
  }
  if (filters.status) {
    conditions.push(`status = $${idx++}`);
    values.push(filters.status);
  }

  const { rows } = await query(
    `SELECT * FROM knowledge_graph_nodes WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC LIMIT 1000`,
    values
  );
  return rows;
}

async function getAllEdges() {
  const { rows } = await query(
    'SELECT * FROM knowledge_graph_edges ORDER BY created_at DESC LIMIT 5000'
  );
  return rows;
}

async function getStats() {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*) FROM knowledge_graph_nodes) as node_count,
      (SELECT COUNT(*) FROM knowledge_graph_edges) as edge_count,
      (SELECT COUNT(DISTINCT entity_type) FROM knowledge_graph_nodes) as type_count
  `);
  return rows[0];
}

async function getNodeById(id) {
  const { rows } = await query('SELECT * FROM knowledge_graph_nodes WHERE id = $1', [id]);
  return rows[0] || null;
}

async function getNodeConnections(nodeId) {
  const { rows } = await query(
    `SELECT e.*,
       sn.label as source_label, sn.entity_type as source_type,
       tn.label as target_label, tn.entity_type as target_type
     FROM knowledge_graph_edges e
     JOIN knowledge_graph_nodes sn ON sn.id = e.source_node_id
     JOIN knowledge_graph_nodes tn ON tn.id = e.target_node_id
     WHERE e.source_node_id = $1 OR e.target_node_id = $1`,
    [nodeId]
  );
  return rows;
}

async function rebuildFromScratch() {
  await query('DELETE FROM knowledge_graph_edges');
  await query('DELETE FROM knowledge_graph_nodes');
}

module.exports = {
  upsertNode, upsertEdge, findNodeByEntity, getAllNodes, getAllEdges,
  getStats, getNodeById, getNodeConnections, rebuildFromScratch,
};
