const express = require('express');
const roomController = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/open', roomController.listOpenRooms);
router.get('/invite/:inviteToken', roomController.getRoomByInvite);
router.post('/create', protect, roomController.createRoom);
router.post('/join', protect, roomController.joinRoom);

module.exports = router;
