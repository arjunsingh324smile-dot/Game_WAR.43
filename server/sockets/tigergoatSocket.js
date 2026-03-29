const Room = require('../models/Room');
const Game = require('../models/Game');
const Transaction = require('../models/Transaction');
const { deductEntryFee, creditPrize, refundEntryFee } = require('../utils/coinManager');

const roomStates = new Map();

const buildInviteLink = (inviteToken) => {
  const base = process.env.APP_BASE_URL || 'http://localhost:5000';
  return `${base}/games/tigergoat.html?invite=${inviteToken}`;
};

const settleWinner = async (roomDoc, winnerPlayer, prizePool) => {
  const commission = Math.floor((prizePool * roomDoc.commissionPercent) / 100);
  const winnerAmount = Math.max(0, prizePool - commission);
  if (winnerAmount > 0) {
    await creditPrize({ userId: winnerPlayer.userId, amount: winnerAmount, roomId: roomDoc._id });
  }
  if (commission > 0) {
    await Transaction.create({
      user: winnerPlayer.userId, type: 'commission', amount: commission,
      room: roomDoc._id, status: 'completed', metadata: { deductedFromPool: true },
    });
  }
  roomDoc.status = 'finished';
  roomDoc.winnerUser = winnerPlayer.userId;
  await roomDoc.save();
  await Game.findOneAndUpdate({ room: roomDoc._id }, { status: 'completed', winnerUser: winnerPlayer.userId, isDraw: false });
};

module.exports = (io, socket) => {
  socket.on('tigergoat:createRoom', async (payload, callback) => {
    try {
      if (!socket.user) return callback({ ok: false, message: 'Login required' });

      const entryFee = Math.max(0, Number(payload?.entryFee || 0));
      const roomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
      const inviteToken = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

      const roomDoc = await Room.create({
        code: roomCode, inviteToken, gameType: 'tigergoat', mode: 'online', entryFee,
        players: [{ user: socket.user.id, socketId: socket.id, ready: true }],
      });

      const state = {
        roomCode, inviteToken, inviteLink: buildInviteLink(inviteToken),
        entryFee, prizePool: 0, status: 'waiting', customState: {}, hostId: socket.user.id,
        players: [{ userId: socket.user.id, username: socket.user.username, socketId: socket.id }]
      };

      roomStates.set(roomCode, state);
      socket.join(roomCode);
      await Game.create({ room: roomDoc._id, type: 'tigergoat', status: 'pending' });

      callback({ ok: true, state });
    } catch (err) { callback({ ok: false, message: err.message }); }
  });

  socket.on('tigergoat:joinRoom', async (payload, callback) => {
    try {
      if (!socket.user) return callback({ ok: false, message: 'Login required' });
      const roomCode = String(payload?.roomCode || '').toUpperCase();
      const inviteToken = String(payload?.inviteToken || '');
      const roomDoc = await Room.findOne(inviteToken ? { inviteToken } : { code: roomCode }).populate('players.user', 'username');

      if (!roomDoc) return callback({ ok: false, message: 'Room not found' });

      let state = roomStates.get(roomDoc.code);
      if (!state) return callback({ ok: false, message: 'Room state lost' });

      const alreadyJoined = state.players.some(p => String(p.userId) === String(socket.user.id));
      if (alreadyJoined) {
        socket.join(state.roomCode);
        return callback({ ok: true, state });
      }

      if (state.players.length >= 2) return callback({ ok: false, message: 'Room full' });

      state.players.push({ userId: socket.user.id, username: socket.user.username, socketId: socket.id });
      state.status = 'active';

      if (state.entryFee > 0) {
        await deductEntryFee({ userId: state.players[0].userId, amount: state.entryFee, roomId: roomDoc._id });
        await deductEntryFee({ userId: state.players[1].userId, amount: state.entryFee, roomId: roomDoc._id });
      }

      state.prizePool = state.entryFee * 2;
      roomDoc.status = 'active';
      roomDoc.prizePool = state.prizePool;
      roomDoc.players.push({ user: socket.user.id, socketId: socket.id, ready: true });
      await roomDoc.save();

      await Game.findOneAndUpdate({ room: roomDoc._id }, { status: 'active' });

      socket.join(state.roomCode);
      io.to(state.roomCode).emit('tigergoat:state', state);
      callback({ ok: true, state });
    } catch (err) { callback({ ok: false, message: err.message }); }
  });

  socket.on('tigergoat:move', async (payload, callback) => {
    try {
      const { roomCode, syncState } = payload;
      const state = roomStates.get(roomCode);
      if (!state || state.status !== 'active') return callback({ ok: false, message: 'Invalid room' });

      state.customState = syncState; // Save current board layout JSON
      socket.broadcast.to(roomCode).emit('tigergoat:state', state);
      callback({ ok: true });
    } catch (err) { callback({ ok: false, message: err.message }); }
  });

  socket.on('tigergoat:gameOver', async (payload, callback) => {
    try {
      const { roomCode, winnerUserId, isDraw } = payload;
      const state = roomStates.get(roomCode);
      if (!state || state.status !== 'active') return callback({ ok: false, message: 'Invalid room' });

      // Security: Only the host can dictate the outcome, or we trust both if agreed (simplified for MVP: trust anyone in room)
      state.status = 'finished';
      const roomDoc = await Room.findOne({ code: state.roomCode });

      if (isDraw) {
        if (state.entryFee > 0) {
           await refundEntryFee({ userId: state.players[0].userId, amount: state.entryFee, roomId: roomDoc._id });
           await refundEntryFee({ userId: state.players[1].userId, amount: state.entryFee, roomId: roomDoc._id });
        }
        roomDoc.status = 'finished'; await roomDoc.save();
        await Game.findOneAndUpdate({ room: roomDoc._id }, { status: 'completed', isDraw: true });
      } else {
        const winnerPlayer = state.players.find(p => String(p.userId) === String(winnerUserId));
        if (winnerPlayer) {
          await settleWinner(roomDoc, winnerPlayer, state.prizePool);
        }
      }

      io.to(state.roomCode).emit('tigergoat:state', state);
      callback({ ok: true });
    } catch (err) { callback({ ok: false, message: err.message }); }
  });
};
