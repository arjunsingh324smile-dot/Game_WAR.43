const Game = require('../models/Game');
const Room = require('../models/Room');

const getGameByRoomCode = async (req, res, next) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() });
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const game = await Game.findOne({ room: room._id }).sort({ createdAt: -1 });
    return res.json({ room, game });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getGameByRoomCode,
};
