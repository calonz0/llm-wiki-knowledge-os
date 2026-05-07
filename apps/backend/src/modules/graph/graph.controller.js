const graphService = require('./graph.service');

async function getGraph(req, res) {
  const { entityType, category, status } = req.query;
  const elements = await graphService.getGraphData({ entityType, category, status });
  res.json({ elements });
}

async function getNodeDetail(req, res) {
  const data = await graphService.getNodeDetail(req.params.id);
  res.json(data);
}

async function rebuildGraph(req, res) {
  const stats = await graphService.rebuildGraph();
  res.json({ message: 'Graph rebuilt', stats });
}

async function getGraphStats(req, res) {
  const stats = await graphService.getStats();
  res.json(stats);
}

module.exports = { getGraph, getNodeDetail, rebuildGraph, getGraphStats };
