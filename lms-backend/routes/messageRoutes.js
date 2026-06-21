// routes/messageRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/messageController');

router.post('/',                   verifyToken, ctrl.sendMessage);
router.get('/inbox',               verifyToken, ctrl.getInbox);
router.get('/unread',              verifyToken, ctrl.getUnreadCount);
router.get('/conversation/:userId',verifyToken, ctrl.getConversation);

module.exports = router;
