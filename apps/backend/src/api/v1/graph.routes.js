const express = require('express');
const ctrl = require('../../modules/graph/graph.controller');

const router = express.Router();

router.get('/', ctrl.getGraph);
router.get('/stats', ctrl.getGraphStats);
router.get('/nodes/:id', ctrl.getNodeDetail);
router.post('/rebuild', ctrl.rebuildGraph);

module.exports = router;
