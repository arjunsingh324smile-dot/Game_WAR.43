const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

const User = require('../models/User');
const Wallet = require('../models/Wallet');

const seedUsers = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/game-hub';
    await mongoose.connect(mongoUri);
    console.log('MongoDB Connected for Seeding...');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('pass123', salt);

    // Seed Admins
    const admins = [];
    for (let i = 1; i <= 3; i++) {
      admins.push({
        username: `admin${i}`,
        email: `admin${i}@gamehub.com`,
        passwordHash,
        role: 'admin',
      });
    }

    // Seed Users
    const users = [];
    for (let i = 1; i <= 10; i++) {
      users.push({
        username: `user${i}`,
        email: `user${i}@gamehub.com`,
        passwordHash,
        role: 'user',
      });
    }

    const allAccounts = [...admins, ...users];

    for (const acc of allAccounts) {
      let user = await User.findOne({ email: acc.email });
      if (!user) {
        user = await User.create(acc);
        console.log(`Created: ${acc.email} | Role: ${acc.role}`);

        // Create wallet with 500 starting coins
        await Wallet.create({ user: user._id, balance: 500 });
        console.log(`- Created Wallet for ${acc.username} with 500 coins`);
      } else {
        console.log(`Exists: ${acc.email}`);
        
        // Ensure wallet exists
        let wallet = await Wallet.findOne({ user: user._id });
        if(!wallet) {
           await Wallet.create({ user: user._id, balance: 500 });
        }
      }
    }

    console.log('\nSeeding Complete! You can log in with pass123');
    process.exit(0);
  } catch (error) {
    console.error('Seeding Error:', error);
    process.exit(1);
  }
};

seedUsers();
