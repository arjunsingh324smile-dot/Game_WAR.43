const express = require('express');
const walletController = require('../controllers/walletController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, walletController.getWallet);
router.post('/deposit', protect, walletController.depositCoins);
router.post('/withdraw', protect, walletController.requestWithdrawal);
router.get('/history', protect, walletController.getHistory);

module.exports = router;
