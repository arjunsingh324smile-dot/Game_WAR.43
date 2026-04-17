const Room = require('../models/Room');

const registerRoomSocket = (io, socket) => {
  socket.on('room:list', async (payload, callback) => {
    // Support both callback-only and payload+callback signatures
    const cb = typeof payload === 'function' ? payload : callback;
    const filter = typeof payload === 'object' ? payload : {};
    try {
      const query = { status: 'waiting', mode: 'online' };
      if (filter.gameType) query.gameType = filter.gameType;
      const rooms = await Room.find(query)
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('players.user', 'username');

      const base = process.env.APP_BASE_URL || 'http://localhost:5000';
      const roomList = rooms.map((room) => ({
        ...room.toObject(),
        inviteLink: `${base}/games/${room.gameType}.html?invite=${room.inviteToken}`,
      }));

      cb({ ok: true, rooms: roomList });
    } catch (error) {
      cb({ ok: false, message: error.message });
    }
  });
};

module.exports = registerRoomSocket;
