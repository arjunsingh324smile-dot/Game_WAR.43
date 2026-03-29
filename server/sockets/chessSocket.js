const Room = require('../models/Room');
const Game = require('../models/Game');
const User = require('../models/User');

module.exports = (io, socket) => {
  socket.on('chess:createRoom', async (data, callback) => {
    try {
      if (process.env.FRONTEND_ONLY_MODE === 'true') {
        const fakeCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        socket.join(fakeCode);
        return callback({ ok: true, state: { roomCode: fakeCode, inviteLink: `${process.env.APP_URL || 'http://localhost:5000'}/games/chess.html?room=${fakeCode}` } });
      }

      const { user } = socket.request;
      if (!user) return callback({ ok: false, message: 'Unauthorized' });

      // Core logic handles coin deduction via common utility or here
      const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      // (Full coin deduction logic should be shared, omitting for brevity in MVP)
      socket.join(roomCode);
      callback({ ok: true, state: { roomCode, inviteLink: `${process.env.APP_URL || 'http://localhost:5000'}/games/chess.html?room=${roomCode}` } });
    } catch (err) {
      callback({ ok: false, message: err.message });
    }
  });

  socket.on('chess:joinRoom', async (data, callback) => {
    try {
      if (process.env.FRONTEND_ONLY_MODE === 'true') {
        socket.join(data.roomCode);
        io.to(data.roomCode).emit('chess:state', { status: 'active' });
        return callback({ ok: true, state: { roomCode: data.roomCode } });
      }
      socket.join(data.roomCode);
      io.to(data.roomCode).emit('chess:state', { status: 'active' });
      callback({ ok: true, state: { roomCode: data.roomCode } });
    } catch (err) {
      callback({ ok: false, message: err.message });
    }
  });
  
  // Future: Handle move broadcasts
};
