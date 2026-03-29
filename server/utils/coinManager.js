const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

const ensureWallet = async (userId) => {
  let wallet = await Wallet.findOne({ user: userId });
  if (!wallet) {
    wallet = await Wallet.create({ user: userId, balance: 0, lockedBalance: 0 });
  }
  return wallet;
};

const addCoins = async ({ userId, amount, type = 'deposit', status = 'completed', metadata = {} }) => {
  if (amount <= 0) {
    throw new Error('Amount must be positive');
  }

  const wallet = await ensureWallet(userId);
  wallet.balance += amount;
  await wallet.save();

  await Transaction.create({
    user: userId,
    type,
    amount,
    status,
    metadata,
  });

  return wallet;
};

const deductEntryFee = async ({ userId, amount, roomId }) => {
  const wallet = await ensureWallet(userId);

  if (wallet.balance < amount) {
    throw new Error('Insufficient balance for entry fee');
  }

  wallet.balance -= amount;
  await wallet.save();

  await Transaction.create({
    user: userId,
    type: 'entry_fee',
    amount,
    room: roomId,
    status: 'completed',
  });

  return wallet;
};

const creditPrize = async ({ userId, amount, roomId }) => {
  return addCoins({
    userId,
    amount,
    type: 'prize',
    status: 'completed',
    metadata: { roomId },
  });
};

const refundEntryFee = async ({ userId, amount, roomId }) => {
  return addCoins({
    userId,
    amount,
    type: 'refund',
    status: 'completed',
    metadata: { roomId },
  });
};

module.exports = {
  ensureWallet,
  addCoins,
  deductEntryFee,
  creditPrize,
  refundEntryFee,
};
