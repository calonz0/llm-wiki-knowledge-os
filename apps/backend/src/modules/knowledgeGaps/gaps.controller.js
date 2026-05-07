const gapsService = require('./gaps.service');

async function listGaps(req, res) {
  const { status, limit = 50, offset = 0 } = req.query;
  const gaps = await gapsService.listGaps({ status, limit: parseInt(limit), offset: parseInt(offset) });
  res.json({ gaps });
}

async function getGap(req, res) {
  const gap = await gapsService.getGapById(req.params.id);
  if (!gap) return res.status(404).json({ error: 'Gap not found' });
  res.json({ gap });
}

async function updateGap(req, res) {
  const gap = await gapsService.updateGap(req.params.id, req.body);
  res.json({ gap });
}

async function resolveGap(req, res) {
  const gap = await gapsService.resolveGap(req.params.id, req.user?.id);
  res.json({ gap });
}

module.exports = { listGaps, getGap, updateGap, resolveGap };
