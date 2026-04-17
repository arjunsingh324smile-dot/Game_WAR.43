const User = require('../models/User');
const Room = require('../models/Room');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const GameConfig = require('../models/GameConfig');
const Game = require('../models/Game');
const { refundEntryFee } = require('../utils/coinManager');

const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    return res.json({ users });
  } catch (error) {
    return next(error);
  }
};

const listTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find().populate('user', 'username email').sort({ createdAt: -1 }).limit(200);
    return res.json({ transactions });
  } catch (error) {
    return next(error);
  }
};

const approveWithdrawal = async (req, res, next) => {
  try {
    const { transactionId } = req.params;
    const { approve } = req.body;

    const transaction = await Transaction.findById(transactionId);
    if (!transaction || transaction.type !== 'withdrawal' || transaction.status !== 'pending') {
      return res.status(404).json({ message: 'Pending withdrawal not found' });
    }

    const wallet = await Wallet.findOne({ user: transaction.user });

    if (approve) {
      transaction.status = 'completed';
      wallet.lockedBalance = Math.max(0, wallet.lockedBalance - transaction.amount);
      await wallet.save();
      await transaction.save();
      return res.json({ message: 'Withdrawal approved', transaction });
    }

    transaction.status = 'rejected';
    wallet.lockedBalance = Math.max(0, wallet.lockedBalance - transaction.amount);
    wallet.balance += transaction.amount;
    await wallet.save();
    await transaction.save();

    return res.json({ message: 'Withdrawal rejected and amount refunded', transaction });
  } catch (error) {
    return next(error);
  }
};

const activeGames = async (req, res, next) => {
  try {
    const rooms = await Room.find({ status: { $in: ['waiting', 'active'] } })
      .populate('players.user', 'username')
      .sort({ updatedAt: -1 });
    return res.json({ rooms });
  } catch (error) {
    return next(error);
  }
};

const fraudSignals = async (req, res, next) => {
  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const rapidWithdrawals = await Transaction.aggregate([
      {
        $match: {
          type: 'withdrawal',
          createdAt: { $gte: oneHourAgo },
        },
      },
      {
        $group: {
          _id: '$user',
          count: { $sum: 1 },
          total: { $sum: '$amount' },
        },
      },
      { $match: { count: { $gte: 3 } } },
      { $sort: { total: -1 } },
    ]);

    const highDeposits = await Transaction.find({
      type: 'deposit',
      amount: { $gte: Number(process.env.FRAUD_HIGH_DEPOSIT_THRESHOLD || 5000) },
      createdAt: { $gte: twentyFourHoursAgo },
    })
      .populate('user', 'username email')
      .sort({ amount: -1 })
      .limit(50);

    return res.json({
      rapidWithdrawals,
      highDeposits,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
};

const getCoinEconomy = async (req, res, next) => {
  try {
    const [walletStats, txStats] = await Promise.all([
      Wallet.aggregate([
        {
          $group: {
            _id: null,
            totalBalance: { $sum: '$balance' },
            totalLockedBalance: { $sum: '$lockedBalance' },
            walletCount: { $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate([
        {
          $group: {
            _id: '$type',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    return res.json({
      walletSummary: walletStats[0] || { totalBalance: 0, totalLockedBalance: 0, walletCount: 0 },
      transactionSummary: txStats,
      defaultCommissionPercent: Number(process.env.DEFAULT_COMMISSION_PERCENT || 10),
    });
  } catch (error) {
    return next(error);
  }
};

const updateCoinEconomy = async (req, res, next) => {
  try {
    const { defaultCommissionPercent } = req.body;
    const percent = Number(defaultCommissionPercent);

    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      return res.status(400).json({ message: 'defaultCommissionPercent must be between 0 and 100' });
    }

    const gameTypes = ['tictactoe', 'ludo', 'snake', 'chess', 'rockpaper', 'tigergoat'];
    await Promise.all(
      gameTypes.map((gameType) =>
        GameConfig.findOneAndUpdate(
          { gameType },
          { $set: { defaultCommissionPercent: percent } },
          { new: true, upsert: true }
        )
      )
    );

    return res.json({ message: 'Coin economy updated', defaultCommissionPercent: percent });
  } catch (error) {
    return next(error);
  }
};

const listGameConfigs = async (req, res, next) => {
  try {
    const gameTypes = ['tictactoe', 'ludo', 'snake', 'chess', 'rockpaper', 'tigergoat'];
    await Promise.all(
      gameTypes.map((gameType) =>
        GameConfig.findOneAndUpdate({ gameType }, { $setOnInsert: { gameType } }, { upsert: true, new: true })
      )
    );

    const configs = await GameConfig.find().sort({ gameType: 1 });
    return res.json({ configs });
  } catch (error) {
    return next(error);
  }
};

const updateGameConfig = async (req, res, next) => {
  try {
    const { gameType } = req.params;
    const allowed = ['tictactoe', 'ludo', 'snake', 'chess', 'rockpaper', 'tigergoat'];
    if (!allowed.includes(gameType)) {
      return res.status(400).json({ message: 'Invalid gameType' });
    }

    const updates = {};
    const keys = [
      'enabled',
      'minEntryFee',
      'maxEntryFee',
      'defaultCommissionPercent',
      'aiEnabled',
      'localModeEnabled',
      'onlineModeEnabled',
    ];

    keys.forEach((key) => {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    });

    const config = await GameConfig.findOneAndUpdate(
      { gameType },
      { $set: updates, $setOnInsert: { gameType } },
      { new: true, upsert: true, runValidators: true }
    );

    return res.json({ message: 'Game config updated', config });
  } catch (error) {
    return next(error);
  }
};

// Admin generates coins for any user (free coins)
const addCoinsToUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { amount } = req.body;
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ message: 'Amount must be a positive number' });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({ message: 'Wallet not found for this user' });
    }

    wallet.balance += amt;
    await wallet.save();

    await Transaction.create({
      user: userId,
      type: 'deposit',
      amount: amt,
      status: 'completed',
      description: 'Admin coin generation',
    });

    return res.json({ message: `${amt} coins added to user`, balance: wallet.balance });
  } catch (error) {
    return next(error);
  }
};

const blockUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.userId, { isBlocked: true }, { new: true }).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ message: 'User blocked', user });
  } catch (error) {
    return next(error);
  }
};

const unblockUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.userId, { isBlocked: false }, { new: true }).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ message: 'User unblocked', user });
  } catch (error) {
    return next(error);
  }
};

const forceEndRoom = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (room.status === 'finished' || room.status === 'cancelled') {
      return res.status(400).json({ message: 'Room already ended' });
    }

    // Refund entry fees to all players
    if (room.entryFee > 0) {
      for (const player of room.players) {
        await refundEntryFee({ userId: player.user, amount: room.entryFee, roomId: room._id });
      }
    }

    room.status = 'cancelled';
    await room.save();
    await Game.findOneAndUpdate({ room: room._id }, { status: 'completed', isDraw: true });

    return res.json({ message: 'Room force-ended, entry fees refunded', room });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listUsers,
  listTransactions,
  approveWithdrawal,
  activeGames,
  fraudSignals,
  getCoinEconomy,
  updateCoinEconomy,
  listGameConfigs,
  updateGameConfig,
  addCoinsToUser,
  blockUser,
  unblockUser,
  forceEndRoom,
};
