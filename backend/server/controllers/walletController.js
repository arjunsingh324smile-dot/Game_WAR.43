const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { addCoins } = require('../utils/coinManager');

const getWallet = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    const transactions = await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20);
    return res.json({ wallet, transactions });
  } catch (error) {
    return next(error);
  }
};

const depositCoins = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount || 0);
    if (amount <= 0) {
      return res.status(400).json({ message: 'Deposit amount must be greater than 0' });
    }

    const wallet = await addCoins({
      userId: req.user._id,
      amount,
      type: 'deposit',
      status: 'completed',
      metadata: { source: 'manual_demo' },
    });

    return res.json({ message: 'Coins deposited', wallet });
  } catch (error) {
    return next(error);
  }
};

const requestWithdrawal = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount || 0);
    if (amount <= 0) {
      return res.status(400).json({ message: 'Withdrawal amount must be greater than 0' });
    }

    const wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet || wallet.balance < amount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    wallet.balance -= amount;
    wallet.lockedBalance += amount;
    await wallet.save();

    const transaction = await Transaction.create({
      user: req.user._id,
      type: 'withdrawal',
      amount,
      status: 'pending',
      metadata: { requestedBy: req.user.username },
    });

    return res.status(201).json({ message: 'Withdrawal request submitted', transaction, wallet });
  } catch (error) {
    return next(error);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ transactions });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getWallet,
  depositCoins,
  requestWithdrawal,
  getHistory,
};
