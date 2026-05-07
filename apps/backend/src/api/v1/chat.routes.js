const express = require('express');
const ctrl = require('../../modules/chat/chat.controller');

const router = express.Router();

router.get('/sessions', ctrl.listSessions);
router.post('/sessions', ctrl.createSession);
router.get('/sessions/:id', ctrl.getSession);
router.post('/message', ctrl.sendMessage);
router.post('/messages/:id/feedback', ctrl.submitFeedback);
router.post('/messages/:id/save-as-wiki', ctrl.saveAsWiki);

module.exports = router;
