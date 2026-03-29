const Room = require('../models/Room');

const registerRoomSocket = (io, socket) => {
  socket.on('room:list', async (callback) => {
    try {
      const rooms = await Room.find({ status: 'waiting', mode: 'online', gameType: 'tictactoe' })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('players.user', 'username');

      const base = process.env.APP_BASE_URL || 'http://localhost:5000';
      const roomList = rooms.map((room) => ({
        ...room.toObject(),
        inviteLink: `${base}/games/tictactoe.html?invite=${room.inviteToken}`,
      }));

      callback({ ok: true, rooms: roomList });
    } catch (error) {
      callback({ ok: false, message: error.message });
    }
  });
};

module.exports = registerRoomSocket;
