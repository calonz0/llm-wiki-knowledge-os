const express = require('express');
const ctrl = require('../../modules/admin/admin.controller');

const router = express.Router();

router.get('/status', ctrl.getStatus);

module.exports = router;
