const User = require('../models/User');
const Room = require('../models/Room');
const Game = require('../models/Game');
const Transaction = require('../models/Transaction');

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { username } = req.body;
    if (username) {
      req.user.username = username;
      await req.user.save();
    }

    return res.json({
      message: 'Profile updated',
      user: {
        id: req.user._id,
        username: req.user.username,
        email: req.user.email,
        role: req.user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getRecentGames = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Fetch rooms played by this user that are finished
    const rooms = await Room.find({
      'players.user': userId,
      status: 'finished'
    }).sort({ updatedAt: -1 }).limit(10);

    const games = await Promise.all(rooms.map(async (r) => {
      const isWinner = String(r.winnerUser) === String(userId);
      const isDraw = !r.winnerUser;
      let coinsWon = 0;
      let coinsLost = r.entryFee || 0;

      if (isWinner) {
        // Player won, getting prize pool minus commission
        const tx = await Transaction.findOne({ room: r._id, user: userId, type: 'prize' });
        if (tx) coinsWon = tx.amount;
        coinsLost = 0;
      } else if (isDraw) {
        coinsLost = 0; // Entry fee refunded
      }

      return {
        id: r._id,
        type: r.gameType,
        mode: r.mode,
        result: isWinner ? 'win' : isDraw ? 'draw' : 'loss',
        coinsWon,
        coinsLost,
        date: r.updatedAt
      };
    }));

    // Calculate basic stats over lifetime
    const allRooms = await Room.find({ 'players.user': userId, status: 'finished' });
    const stats = {
      total: allRooms.length,
      wins: allRooms.filter(r => String(r.winnerUser) === String(userId)).length,
      draws: allRooms.filter(r => !r.winnerUser).length,
    };
    stats.losses = stats.total - stats.wins - stats.draws;

    return res.json({ games, stats });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getRecentGames,
};
