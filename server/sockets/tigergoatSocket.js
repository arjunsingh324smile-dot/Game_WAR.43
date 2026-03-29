const Room = require('../models/Room');
const Game = require('../models/Game');

module.exports = (io, socket) => {
  socket.on('tigergoat:createRoom', async (data, callback) => {
    try {
      if (process.env.FRONTEND_ONLY_MODE === 'true') {
        const fakeCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        socket.join(fakeCode);
        return callback({ ok: true, state: { roomCode: fakeCode, inviteLink: `${process.env.APP_URL || 'http://localhost:5000'}/games/tigergoat.html?room=${fakeCode}` } });
      }
      const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      socket.join(roomCode);
      callback({ ok: true, state: { roomCode, inviteLink: `${process.env.APP_URL || 'http://localhost:5000'}/games/tigergoat.html?room=${roomCode}` } });
    } catch (err) {
      callback({ ok: false, message: err.message });
    }
  });

  socket.on('tigergoat:joinRoom', async (data, callback) => {
    try {
      socket.join(data.roomCode);
      io.to(data.roomCode).emit('tigergoat:state', { status: 'active' });
      callback({ ok: true, state: { roomCode: data.roomCode } });
    } catch (err) {
      callback({ ok: false, message: err.message });
    }
  });
};
