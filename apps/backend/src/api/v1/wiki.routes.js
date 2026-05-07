const express = require('express');
const ctrl = require('../../modules/wiki/wiki.controller');

const router = express.Router();

router.get('/', ctrl.listWikiEntries);
router.get('/review-queue', ctrl.getReviewQueue);
router.get('/:id', ctrl.getWikiEntry);
router.post('/', ctrl.createWikiEntry);
router.patch('/:id', ctrl.updateWikiEntry);
router.post('/:id/approve', ctrl.approveWikiEntry);
router.post('/:id/reject', ctrl.rejectWikiEntry);
router.post('/:id/reindex', ctrl.reindexWikiEntry);
router.post('/:id/archive', ctrl.archiveWikiEntry);
router.delete('/:id', ctrl.deleteWikiEntry);

module.exports = router;
