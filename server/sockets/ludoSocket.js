const Room = require('../models/Room');
const Game = require('../models/Game');
const { deductEntryFee } = require('../utils/coinManager');

const roomStates = new Map();

const createCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const createInviteToken = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const getPublicState = (state) => ({
  roomCode: state.roomCode,
  inviteToken: state.inviteToken,
  status: state.status,
  entryFee: state.entryFee,
  players: state.players,
  turn: state.turn,
});

const registerLudoSocket = (io, socket) => {
  socket.on('ludo:createRoom', async (payload, callback) => {
    try {
      if (socket.user.role !== 'user' && socket.user.role !== 'admin') {
        return callback({ ok: false, message: 'Login required' });
      }

      const entryFee = Math.max(0, Number(payload?.entryFee || 0));
      const roomCode = createCode();
      const inviteToken = createInviteToken();

      const roomDoc = await Room.create({
        code: roomCode,
        inviteToken,
        gameType: 'ludo',
        mode: 'online',
        entryFee,
        players: [{ user: socket.user.id, socketId: socket.id, ready: true }]
      });

      const gameState = {
        roomCode,
        inviteToken,
        status: 'waiting',
        entryFee,
        turn: 0,
        players: [{ userId: socket.user.id, username: socket.user.username, socketId: socket.id }]
      };

      roomStates.set(roomCode, gameState);
      socket.join(roomCode);

      await Game.create({ room: roomDoc._id, type: 'ludo', state: gameState, status: 'pending' });

      return callback({ ok: true, state: getPublicState(gameState) });
    } catch (e) {
      return callback({ ok: false, message: e.message });
    }
  });

  socket.on('ludo:joinRoom', async (payload, callback) => {
    try {
      if (socket.user.role !== 'user' && socket.user.role !== 'admin') {
        return callback({ ok: false, message: 'Login required' });
      }

      const roomCode = String(payload?.roomCode || '').toUpperCase();
      const roomDoc = await Room.findOne({ code: roomCode }).populate('players.user', 'username');
      if (!roomDoc) return callback({ ok: false, message: 'Room not found' });

      let gameState = roomStates.get(roomCode);
      if (!gameState) return callback({ ok: false, message: 'Game has expired from memory' });

      const alreadyJoined = gameState.players.some(p => String(p.userId) === String(socket.user.id));
      if (alreadyJoined) {
        socket.join(roomCode);
        return callback({ ok: true, state: getPublicState(gameState) });
      }

      if (gameState.players.length >= 4) return callback({ ok: false, message: 'Room full' });

      gameState.players.push({ userId: socket.user.id, username: socket.user.username, socketId: socket.id });
      
      // For simplicity, start when 2 players join, or we could wait for host.
      // E.g. start right away for 2 players based on the task for multiplayer.
      gameState.status = 'active';

      if (gameState.entryFee > 0) {
        await deductEntryFee({ userId: gameState.players[0].userId, amount: gameState.entryFee, roomId: roomDoc._id });
        await deductEntryFee({ userId: gameState.players[1].userId, amount: gameState.entryFee, roomId: roomDoc._id });
      }

      roomDoc.status = 'active';
      roomDoc.prizePool = gameState.entryFee * 2;
      roomDoc.players.push({ user: socket.user.id, socketId: socket.id, ready: true });
      await roomDoc.save();

      socket.join(roomCode);
      io.to(roomCode).emit('ludo:state', getPublicState(gameState));

      return callback({ ok: true, state: getPublicState(gameState) });
    } catch (e) {
      return callback({ ok: false, message: e.message });
    }
  });

  socket.on('ludo:roll', (payload) => {
    const roomCode = payload?.roomCode;
    const gameState = roomStates.get(roomCode);
    if (!gameState || gameState.status !== 'active') return;

    io.to(roomCode).emit('ludo:diceRolled', { dice: payload.dice, playerIdx: payload.playerIdx });
  });
};

module.exports = registerLudoSocket;
