const express = require('express');
const gameController = require('../controllers/gameController');

const router = express.Router();

router.get('/room/:code', gameController.getGameByRoomCode);

module.exports = router;
