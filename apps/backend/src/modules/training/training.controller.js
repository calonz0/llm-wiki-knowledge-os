const trainingService = require('./training.service');
const fileStorage = require('../../infrastructure/storage/fileStorage');
const fs = require('fs');

async function listExamples(req, res) {
  const { sourceType, feedbackLabel, limit = 100, offset = 0 } = req.query;
  const result = await trainingService.getExamples({
    sourceType, feedbackLabel, limit: parseInt(limit), offset: parseInt(offset),
  });
  res.json(result);
}

async function createExample(req, res) {
  const example = await trainingService.createExample(req.body);
  res.status(201).json({ example });
}

async function exportDataset(req, res) {
  const dataset = await trainingService.exportDataset(req.body);
  res.status(201).json({ dataset });
}

async function listDatasets(req, res) {
  const datasets = await trainingService.listDatasets();
  res.json({ datasets });
}

async function downloadDataset(req, res) {
  const dataset = await trainingService.getDataset(req.params.id);
  if (!dataset.file_path || !fs.existsSync(dataset.file_path)) {
    return res.status(404).json({ error: 'Dataset file not found' });
  }
  res.download(dataset.file_path);
}

module.exports = { listExamples, createExample, exportDataset, listDatasets, downloadDataset };
