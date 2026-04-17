const express = require('express');
const rateLimit = require('express-rate-limit');
const walletController = require('../controllers/walletController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const withdrawLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many withdrawal requests. Try again in 1 hour.' },
});

router.get('/', protect, walletController.getWallet);
router.post('/deposit', protect, walletController.depositCoins);
router.post('/withdraw', protect, withdrawLimiter, walletController.requestWithdrawal);
router.get('/history', protect, walletController.getHistory);

module.exports = router;
