require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

const SALT_ROUNDS = 10;

const ADMINS = [
  { username: 'superadmin', email: 'superadmin@war43.test', password: 'Admin@9001', role: 'admin' },
  { username: 'ecoadmin', email: 'ecoadmin@war43.test', password: 'Eco@9002', role: 'admin' },
  { username: 'monitor', email: 'monitor@war43.test', password: 'Mon@9003', role: 'admin' },
];

const PLAYERS = [
  { username: 'arjun_thapa', email: 'arjun@war43.test', password: 'Play@1001', coins: 500 },
  { username: 'sita_rai', email: 'sita@war43.test', password: 'Play@1002', coins: 500 },
  { username: 'bikash_gurung', email: 'bikash@war43.test', password: 'Play@1003', coins: 200 },
  { username: 'priya_shrestha', email: 'priya@war43.test', password: 'Play@1004', coins: 1000 },
  { username: 'rajan_tamang', email: 'rajan@war43.test', password: 'Play@1005', coins: 50 },
  { username: 'anita_magar', email: 'anita@war43.test', password: 'Play@1006', coins: 300 },
  { username: 'deepak_kc', email: 'deepak@war43.test', password: 'Play@1007', coins: 750 },
  { username: 'kamala_limbu', email: 'kamala@war43.test', password: 'Play@1008', coins: 150 },
  { username: 'suresh_pandey', email: 'suresh@war43.test', password: 'Play@1009', coins: 0 },
  { username: 'nisha_bhatt', email: 'nisha@war43.test', password: 'Play@1010', coins: 2000 },
];

const ensureWallet = async (userId, balance) => {
  await Wallet.findOneAndUpdate(
    { user: userId },
    { $set: { balance, lockedBalance: 0 } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
};

const ensureDepositTransaction = async (userId, coins) => {
  if (coins <= 0) {
    return;
  }

  const existingDeposit = await Transaction.findOne({
    user: userId,
    type: 'deposit',
    description: 'Tester seed balance',
  });

  if (!existingDeposit) {
    await Transaction.create({
      user: userId,
      type: 'deposit',
      amount: coins,
      status: 'completed',
      description: 'Tester seed balance',
    });
  }
};

const seedTesters = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/gamewar43';

  try {
    await mongoose.connect(mongoUri);
    console.log(`Connected to MongoDB: ${mongoUri}`);

    // Seed admins (create or refresh password/role)
    for (const admin of ADMINS) {
      const passwordHash = await bcrypt.hash(admin.password, SALT_ROUNDS);
      const user = await User.findOneAndUpdate(
        { email: admin.email },
        {
          $set: {
            username: admin.username,
            passwordHash,
            role: admin.role,
            isBlocked: false,
          },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );

      await ensureWallet(user._id, 0);
      console.log(`READY: ${admin.email} | Role: ${admin.role} | Coins: 0`);
    }

    // Seed players (create or refresh password/wallet)
    for (const player of PLAYERS) {
      const passwordHash = await bcrypt.hash(player.password, SALT_ROUNDS);
      const user = await User.findOneAndUpdate(
        { email: player.email },
        {
          $set: {
            username: player.username,
            passwordHash,
            role: 'user',
            isBlocked: false,
          },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );

      await ensureWallet(user._id, player.coins);
      await ensureDepositTransaction(user._id, player.coins);

      console.log(`READY: ${player.email} | Role: user | Coins: ${player.coins}`);
    }

    console.log('\nSeed complete. 13 tester accounts processed.');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

seedTesters();
