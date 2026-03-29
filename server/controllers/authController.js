const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { isValidEmail, isStrongPassword } = require('../utils/validator');

const FRONTEND_ONLY_MODE = String(process.env.FRONTEND_ONLY_MODE || 'false').toLowerCase() === 'true';

const TEST_USERS = {
  'admin@test.com': {
    id: 'mock-admin-id',
    username: 'admin_test',
    email: 'admin@test.com',
    role: 'admin',
    password: 'admin123',
  },
  'user@test.com': {
    id: 'mock-user-id',
    username: 'user_test',
    email: 'user@test.com',
    role: 'user',
    password: 'user123',
  },
};

const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'username, email, password are required' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) {
      return res.status(409).json({ message: 'User already exists with email or username' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, passwordHash, role: 'user' });
    // SIGNUP BONUS: 100 free coins for every new user
    await Wallet.create({ user: user._id, balance: 100, lockedBalance: 0 });
    const Transaction = require('../models/Transaction');
    await Transaction.create({ user: user._id, type: 'deposit', amount: 100, status: 'completed', description: 'Signup bonus' });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Registered successfully',
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    if (FRONTEND_ONLY_MODE) {
      const testUser = TEST_USERS[email];
      if (!testUser || testUser.password !== password) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const mockUser = {
        _id: testUser.id,
        username: testUser.username,
        email: testUser.email,
        role: testUser.role,
      };

      const token = signToken(mockUser);
      return res.json({
        message: 'Logged in successfully (frontend-only mode)',
        token,
        user: { id: mockUser._id, username: mockUser.username, email: mockUser.email, role: mockUser.role },
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: 'User account is blocked' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Logged in successfully',
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
};

const me = async (req, res) => {
  return res.json({ user: req.user });
};

module.exports = {
  register,
  login,
  me,
};
