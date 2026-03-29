const Game = require('../models/Game');
const Room = require('../models/Room');
const Transaction = require('../models/Transaction');
const { deductEntryFee, creditPrize, refundEntryFee } = require('../utils/coinManager');

const roomStates = new Map();

const buildInviteLink = (inviteToken) => {
  const base = process.env.APP_BASE_URL || 'http://localhost:5000';
  return `${base}/games/rockpaper.html?invite=${inviteToken}`;
};

const getPublicState = (state) => ({
  roomCode: state.roomCode,
  inviteToken: state.inviteToken,
  inviteLink: state.inviteLink,
  entryFee: state.entryFee,
  prizePool: state.prizePool,
  status: state.status,
  players: state.players.map(p => ({
    userId: p.userId, username: p.username,
    hasMoved: !!p.move,
    score: p.score
  })),
  round: state.round,
  totalRounds: state.totalRounds,
  lastReveal: state.lastReveal, // { p1Move, p2Move, winnerIndex: 0|1|-1 }
  matchWinnerUserId: state.matchWinnerUserId
});

const calculateWinner = (p1Move, p2Move) => {
  if (p1Move === p2Move) return -1;
  const wins = { 'rock': 'scissors', 'paper': 'rock', 'scissors': 'paper' };
  if (wins[p1Move] === p2Move) return 0;
  return 1;
};

const settleWinner = async (roomDoc, state, winnerPlayer) => {
  const commission = Math.floor((state.prizePool * roomDoc.commissionPercent) / 100);
  const winnerAmount = Math.max(0, state.prizePool - commission);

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

  await Game.findOneAndUpdate(
    { room: roomDoc._id },
    { status: 'completed', winnerUser: winnerPlayer.userId, isDraw: false, state: { scoreP1: state.players[0].score, scoreP2: state.players[1].score } }
  );
};

module.exports = (io, socket) => {
  socket.on('rockpaper:createRoom', async (payload, callback) => {
    try {
      if (!socket.user || (socket.user.role !== 'user' && socket.user.role !== 'admin')) {
        return callback({ ok: false, message: 'Login required' });
      }

      const entryFee = Math.max(0, Number(payload?.entryFee || 0));
      const totalRounds = Number(payload?.totalRounds || 1);
      const roomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
      const inviteToken = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

      const roomDoc = await Room.create({
        code: roomCode, inviteToken, gameType: 'rockpaper', mode: 'online', entryFee,
        players: [{ user: socket.user.id, socketId: socket.id, ready: true }],
      });

      const state = {
        roomCode, inviteToken, inviteLink: buildInviteLink(inviteToken),
        entryFee, prizePool: 0, status: 'waiting',
        round: 1, totalRounds, lastReveal: null, matchWinnerUserId: null,
        players: [{ userId: socket.user.id, username: socket.user.username, socketId: socket.id, score: 0, move: null }]
      };

      roomStates.set(roomCode, state);
      socket.join(roomCode);

      await Game.create({ room: roomDoc._id, type: 'rockpaper', state: { round: 1 }, status: 'pending' });

      callback({ ok: true, state: getPublicState(state) });
    } catch (err) { callback({ ok: false, message: err.message }); }
  });

  socket.on('rockpaper:joinRoom', async (payload, callback) => {
    try {
      if (!socket.user) return callback({ ok: false, message: 'Login required' });

      const roomCode = String(payload?.roomCode || '').toUpperCase();
      const inviteToken = String(payload?.inviteToken || '');
      const roomDoc = await Room.findOne(inviteToken ? { inviteToken } : { code: roomCode }).populate('players.user', 'username');

      if (!roomDoc) return callback({ ok: false, message: 'Room not found' });

      let state = roomStates.get(roomDoc.code);
      if (!state) {
        // Fallback or reconstruct if server restarted (simplified for MVP)
        return callback({ ok: false, message: 'Room state lost' });
      }

      const alreadyJoined = state.players.some(p => String(p.userId) === String(socket.user.id));
      if (alreadyJoined) {
        socket.join(state.roomCode);
        return callback({ ok: true, state: getPublicState(state) });
      }

      if (state.players.length >= 2) return callback({ ok: false, message: 'Room full' });

      state.players.push({ userId: socket.user.id, username: socket.user.username, socketId: socket.id, score: 0, move: null });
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

      await Game.findOneAndUpdate({ room: roomDoc._id }, { status: 'active', currentTurnUser: null });

      socket.join(state.roomCode);
      io.to(state.roomCode).emit('rockpaper:state', getPublicState(state));
      callback({ ok: true, state: getPublicState(state) });
    } catch (err) { callback({ ok: false, message: err.message }); }
  });

  socket.on('rockpaper:move', async (payload, callback) => {
    try {
      const { roomCode, move } = payload;
      const state = roomStates.get(roomCode);
      if (!state || state.status !== 'active') return callback({ ok: false, message: 'Invalid or inactive room' });

      const pIndex = state.players.findIndex(p => String(p.userId) === String(socket.user.id));
      if (pIndex === -1) return callback({ ok: false, message: 'Not in this match' });
      if (!['rock','paper','scissors'].includes(move)) return callback({ ok: false, message: 'Invalid move' });

      state.players[pIndex].move = move;

      // Check if both have moved
      if (state.players[0].move && state.players[1].move) {
        const m1 = state.players[0].move;
        const m2 = state.players[1].move;
        const roundWinnerIndex = calculateWinner(m1, m2);

        if (roundWinnerIndex !== -1) {
          state.players[roundWinnerIndex].score += 1;
        }

        state.lastReveal = { p1Move: m1, p2Move: m2, winnerIndex: roundWinnerIndex };
        state.players.forEach(p => p.move = null);

        const neededToWin = Math.floor(state.totalRounds / 2) + 1;
        const p1WinsMatch = state.players[0].score >= neededToWin;
        const p2WinsMatch = state.players[1].score >= neededToWin;
        const isLastRound = state.round >= state.totalRounds;

        if (p1WinsMatch || p2WinsMatch || isLastRound) {
          state.status = 'finished';
          let matchWinner = null;
          if (state.players[0].score > state.players[1].score) matchWinner = state.players[0];
          else if (state.players[1].score > state.players[0].score) matchWinner = state.players[1];

          if (matchWinner) {
            state.matchWinnerUserId = matchWinner.userId;
            const roomDoc = await Room.findOne({ code: state.roomCode });
            await settleWinner(roomDoc, state, matchWinner);
          } else {
             // Draw
             const roomDoc = await Room.findOne({ code: state.roomCode });
             if (state.entryFee > 0) {
               await refundEntryFee({ userId: state.players[0].userId, amount: state.entryFee, roomId: roomDoc._id });
               await refundEntryFee({ userId: state.players[1].userId, amount: state.entryFee, roomId: roomDoc._id });
             }
             roomDoc.status = 'finished'; await roomDoc.save();
             await Game.findOneAndUpdate({ room: roomDoc._id }, { status: 'completed', isDraw: true });
          }
        } else {
          state.round += 1;
        }

        // Delay slightly so clients can show animations before state clears
        io.to(state.roomCode).emit('rockpaper:state', getPublicState(state));
        return callback({ ok: true });
      }

      // One player played, emit wait state
      io.to(state.roomCode).emit('rockpaper:state', getPublicState(state));
      callback({ ok: true });
    } catch (err) { callback({ ok: false, message: err.message }); }
  });
};
