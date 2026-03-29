const Game = require('../models/Game');
const Room = require('../models/Room');
const Transaction = require('../models/Transaction');
const { checkTicTacToeWinner, isTicTacToeDraw } = require('../utils/gameRules');
const { deductEntryFee, creditPrize, refundEntryFee } = require('../utils/coinManager');

const roomStates = new Map();

const createCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const createInviteToken = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const buildInviteLink = (inviteToken) => {
  const base = process.env.APP_BASE_URL || 'http://localhost:5000';
  return `${base}/games/tictactoe.html?invite=${inviteToken}`;
};

const getPublicState = (state) => ({
  roomCode: state.roomCode,
  inviteToken: state.inviteToken,
  inviteLink: state.inviteLink,
  board: state.board,
  turn: state.turn,
  status: state.status,
  entryFee: state.entryFee,
  prizePool: state.prizePool,
  players: state.players.map((p) => ({ userId: p.userId, username: p.username, symbol: p.symbol })),
  winnerSymbol: state.winnerSymbol,
  winningUserId: state.winningUserId,
});

const settleWinner = async (roomDoc, gameState, winnerPlayer) => {
  const commission = Math.floor((gameState.prizePool * roomDoc.commissionPercent) / 100);
  const winnerAmount = Math.max(0, gameState.prizePool - commission);

  if (winnerAmount > 0) {
    await creditPrize({ userId: winnerPlayer.userId, amount: winnerAmount, roomId: roomDoc._id });
  }

  if (commission > 0) {
    await Transaction.create({
      user: winnerPlayer.userId,
      type: 'commission',
      amount: commission,
      room: roomDoc._id,
      status: 'completed',
      metadata: { deductedFromPool: true },
    });
  }

  roomDoc.status = 'finished';
  roomDoc.winnerUser = winnerPlayer.userId;
  await roomDoc.save();

  await Game.findOneAndUpdate(
    { room: roomDoc._id },
    {
      status: 'completed',
      winnerUser: winnerPlayer.userId,
      isDraw: false,
      state: { board: gameState.board, winnerSymbol: gameState.winnerSymbol },
    },
    { new: true }
  );
};

const settleDraw = async (roomDoc, gameState) => {
  for (const player of gameState.players) {
    if (gameState.entryFee > 0) {
      await refundEntryFee({ userId: player.userId, amount: gameState.entryFee, roomId: roomDoc._id });
    }
  }

  roomDoc.status = 'finished';
  await roomDoc.save();

  await Game.findOneAndUpdate(
    { room: roomDoc._id },
    {
      status: 'completed',
      winnerUser: null,
      isDraw: true,
      state: { board: gameState.board },
    },
    { new: true }
  );
};

const registerTicTacToeSocket = (io, socket) => {
  socket.on('ttt:createRoom', async (payload, callback) => {
    try {
      if (socket.user.role !== 'user' && socket.user.role !== 'admin') {
        return callback({ ok: false, message: 'Login required to create multiplayer room' });
      }

      const entryFee = Math.max(0, Number(payload?.entryFee || 0));
      const roomCode = createCode();
      const inviteToken = createInviteToken();

      const roomDoc = await Room.create({
        code: roomCode,
        inviteToken,
        gameType: 'tictactoe',
        mode: 'online',
        entryFee,
        players: [
          {
            user: socket.user.id,
            socketId: socket.id,
            symbol: 'X',
            ready: true,
          },
        ],
      });

      const gameState = {
        roomCode,
        inviteToken,
        inviteLink: buildInviteLink(inviteToken),
        board: Array(9).fill(null),
        turn: 'X',
        status: 'waiting',
        entryFee,
        prizePool: 0,
        winnerSymbol: null,
        winningUserId: null,
        players: [
          {
            userId: socket.user.id,
            username: socket.user.username,
            symbol: 'X',
            socketId: socket.id,
          },
        ],
      };

      roomStates.set(roomCode, gameState);
      socket.join(roomCode);

      await Game.create({
        room: roomDoc._id,
        type: 'tictactoe',
        state: { board: gameState.board },
        status: 'pending',
      });

      return callback({ ok: true, state: getPublicState(gameState) });
    } catch (error) {
      return callback({ ok: false, message: error.message });
    }
  });

  socket.on('ttt:joinRoom', async (payload, callback) => {
    try {
      if (socket.user.role !== 'user' && socket.user.role !== 'admin') {
        return callback({ ok: false, message: 'Login required to join multiplayer room' });
      }

      const roomCode = String(payload?.roomCode || '').toUpperCase();
      const inviteToken = String(payload?.inviteToken || '');
      const roomDoc = await Room.findOne(inviteToken ? { inviteToken } : { code: roomCode }).populate(
        'players.user',
        'username'
      );

      if (!roomDoc) {
        return callback({ ok: false, message: 'Room not found' });
      }

      const finalRoomCode = roomDoc.code;
      let gameState = roomStates.get(finalRoomCode);

      if (!gameState) {
        const gameDoc = await Game.findOne({ room: roomDoc._id }).sort({ createdAt: -1 });
        gameState = {
          roomCode: roomDoc.code,
          inviteToken: roomDoc.inviteToken,
          inviteLink: buildInviteLink(roomDoc.inviteToken),
          board: Array.isArray(gameDoc?.state?.board) ? gameDoc.state.board : Array(9).fill(null),
          turn: 'X',
          status: roomDoc.status === 'active' ? 'active' : 'waiting',
          entryFee: roomDoc.entryFee,
          prizePool: roomDoc.prizePool || 0,
          winnerSymbol: null,
          winningUserId: roomDoc.winnerUser || null,
          players: (roomDoc.players || []).map((p, i) => ({
            userId: String(p.user._id || p.user),
            username: p.user.username || `Player ${i + 1}`,
            symbol: p.symbol || (i === 0 ? 'X' : 'O'),
            socketId: p.socketId || null,
          })),
        };
        roomStates.set(finalRoomCode, gameState);
      }

      const alreadyJoined = gameState.players.some((player) => String(player.userId) === String(socket.user.id));
      if (alreadyJoined) {
        socket.join(finalRoomCode);
        return callback({ ok: true, state: getPublicState(gameState) });
      }

      if (gameState.players.length >= 2) {
        return callback({ ok: false, message: 'Room is full' });
      }

      const secondPlayer = {
        userId: socket.user.id,
        username: socket.user.username,
        symbol: 'O',
        socketId: socket.id,
      };

      gameState.players.push(secondPlayer);
      gameState.status = 'active';

      if (gameState.entryFee > 0) {
        await deductEntryFee({ userId: gameState.players[0].userId, amount: gameState.entryFee, roomId: roomDoc._id });
        await deductEntryFee({ userId: gameState.players[1].userId, amount: gameState.entryFee, roomId: roomDoc._id });
      }

      gameState.prizePool = gameState.entryFee * 2;

      roomDoc.status = 'active';
      roomDoc.players = [
        {
          user: gameState.players[0].userId,
          socketId: gameState.players[0].socketId,
          symbol: 'X',
          ready: true,
        },
        {
          user: gameState.players[1].userId,
          socketId: gameState.players[1].socketId,
          symbol: 'O',
          ready: true,
        },
      ];
      roomDoc.prizePool = gameState.prizePool;
      await roomDoc.save();

      await Game.findOneAndUpdate(
        { room: roomDoc._id },
        {
          status: 'active',
          state: { board: gameState.board, players: gameState.players },
          currentTurnUser: gameState.players[0].userId,
        },
        { new: true }
      );

      socket.join(finalRoomCode);
      io.to(finalRoomCode).emit('ttt:state', getPublicState(gameState));

      return callback({ ok: true, state: getPublicState(gameState) });
    } catch (error) {
      return callback({ ok: false, message: error.message });
    }
  });

  socket.on('ttt:move', async (payload, callback) => {
    try {
      const roomCode = String(payload?.roomCode || '').toUpperCase();
      const index = Number(payload?.index);
      const gameState = roomStates.get(roomCode);
      const roomDoc = await Room.findOne({ code: roomCode });

      if (!gameState || !roomDoc) {
        return callback({ ok: false, message: 'Room not found' });
      }

      if (gameState.status !== 'active') {
        return callback({ ok: false, message: 'Game is not active' });
      }

      if (!Number.isInteger(index) || index < 0 || index > 8) {
        return callback({ ok: false, message: 'Invalid board position' });
      }

      const player = gameState.players.find((p) => String(p.userId) === String(socket.user.id));
      if (!player) {
        return callback({ ok: false, message: 'You are not a player in this room' });
      }

      if (player.symbol !== gameState.turn) {
        return callback({ ok: false, message: 'Not your turn' });
      }

      if (gameState.board[index] !== null) {
        return callback({ ok: false, message: 'Cell is already occupied' });
      }

      gameState.board[index] = player.symbol;

      const winnerSymbol = checkTicTacToeWinner(gameState.board);
      if (winnerSymbol) {
        const winnerPlayer = gameState.players.find((p) => p.symbol === winnerSymbol);
        gameState.status = 'finished';
        gameState.winnerSymbol = winnerSymbol;
        gameState.winningUserId = winnerPlayer.userId;

        await settleWinner(roomDoc, gameState, winnerPlayer);
        io.to(roomCode).emit('ttt:state', getPublicState(gameState));
        return callback({ ok: true, state: getPublicState(gameState) });
      }

      if (isTicTacToeDraw(gameState.board)) {
        gameState.status = 'finished';
        await settleDraw(roomDoc, gameState);
        io.to(roomCode).emit('ttt:state', getPublicState(gameState));
        return callback({ ok: true, state: getPublicState(gameState) });
      }

      gameState.turn = gameState.turn === 'X' ? 'O' : 'X';

      await Game.findOneAndUpdate(
        { room: roomDoc._id },
        {
          state: { board: gameState.board },
          currentTurnUser: gameState.players.find((p) => p.symbol === gameState.turn)?.userId || null,
        },
        { new: true }
      );

      io.to(roomCode).emit('ttt:state', getPublicState(gameState));
      return callback({ ok: true, state: getPublicState(gameState) });
    } catch (error) {
      return callback({ ok: false, message: error.message });
    }
  });
};

module.exports = registerTicTacToeSocket;
