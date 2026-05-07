const express = require('express');

const router = express.Router();

router.use('/health', require('./health.routes'));
router.use('/documents', require('./documents.routes'));
router.use('/wiki', require('./wiki.routes'));
router.use('/chat', require('./chat.routes'));
router.use('/training', require('./training.routes'));
router.use('/graph', require('./graph.routes'));
router.use('/quality', require('./quality.routes'));
router.use('/gaps', require('./gaps.routes'));
router.use('/admin', require('./admin.routes'));

module.exports = router;
