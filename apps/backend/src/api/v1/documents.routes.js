const express = require('express');
const upload = require('../middleware/upload');
const ctrl = require('../../modules/documents/document.controller');

const router = express.Router();

router.get('/', ctrl.listDocuments);
router.post('/upload', upload.single('file'), ctrl.uploadDocument);
router.get('/:id', ctrl.getDocument);
router.post('/:id/reprocess', ctrl.reprocessDocument);
router.post('/:id/generate-wiki', ctrl.generateWikiFromDocument);
router.delete('/:id', ctrl.deleteDocument);

module.exports = router;
