const Room = require('../models/Room');

const generateRoomCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const generateInviteToken = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const buildInviteLink = (inviteToken) => {
  const base = process.env.APP_BASE_URL || 'http://localhost:5000';
  return `${base}/games/tictactoe.html?invite=${inviteToken}`;
};

const createRoom = async (req, res, next) => {
  try {
    const { gameType = 'tictactoe', mode = 'online', entryFee = 0, commissionPercent = 10 } = req.body;
    const inviteToken = generateInviteToken();

    const room = await Room.create({
      code: generateRoomCode(),
      inviteToken,
      gameType,
      mode,
      entryFee,
      commissionPercent,
      players: [{ user: req.user._id }],
    });

    return res.status(201).json({ room, inviteLink: buildInviteLink(inviteToken) });
  } catch (error) {
    return next(error);
  }
};

const joinRoom = async (req, res, next) => {
  try {
    const { code, inviteToken } = req.body;
    const room = await Room.findOne(
      inviteToken ? { inviteToken: String(inviteToken) } : { code: String(code).toUpperCase() }
    );

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (room.players.length >= room.maxPlayers) {
      return res.status(400).json({ message: 'Room is full' });
    }

    const alreadyJoined = room.players.some((player) => String(player.user) === String(req.user._id));
    if (!alreadyJoined) {
      room.players.push({ user: req.user._id });
      await room.save();
    }

    return res.json({ room, inviteLink: buildInviteLink(room.inviteToken) });
  } catch (error) {
    return next(error);
  }
};

const getRoomByInvite = async (req, res, next) => {
  try {
    const { inviteToken } = req.params;
    const room = await Room.findOne({ inviteToken }).populate('players.user', 'username');

    if (!room) {
      return res.status(404).json({ message: 'Room not found for invite token' });
    }

    return res.json({ room, inviteLink: buildInviteLink(inviteToken) });
  } catch (error) {
    return next(error);
  }
};

const listOpenRooms = async (req, res, next) => {
  try {
    const rooms = await Room.find({ status: 'waiting', mode: 'online' })
      .populate('players.user', 'username')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({ rooms });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createRoom,
  joinRoom,
  getRoomByInvite,
  listOpenRooms,
};
