const express = require('express');
const ctrl = require('../../modules/training/training.controller');

const router = express.Router();

router.get('/examples', ctrl.listExamples);
router.post('/examples', ctrl.createExample);
router.post('/datasets/export', ctrl.exportDataset);
router.get('/datasets', ctrl.listDatasets);
router.get('/datasets/:id/download', ctrl.downloadDataset);

module.exports = router;
