const express = require('express');
const ctrl = require('../../modules/knowledgeGaps/gaps.controller');

const router = express.Router();

router.get('/', ctrl.listGaps);
router.get('/:id', ctrl.getGap);
router.patch('/:id', ctrl.updateGap);
router.post('/:id/resolve', ctrl.resolveGap);

module.exports = router;
