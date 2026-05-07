const express = require('express');
const ctrl = require('../../modules/quality/quality.controller');

const router = express.Router();

router.get('/summary', ctrl.getSummary);
router.get('/events', ctrl.getEvents);

module.exports = router;
