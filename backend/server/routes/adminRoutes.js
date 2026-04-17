const express = require('express');
const adminController = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/users', adminController.listUsers);
router.get('/transactions', adminController.listTransactions);
router.get('/active-games', adminController.activeGames);
router.get('/fraud-signals', adminController.fraudSignals);
router.get('/economy', adminController.getCoinEconomy);
router.patch('/economy', adminController.updateCoinEconomy);
router.get('/game-configs', adminController.listGameConfigs);
router.patch('/game-configs/:gameType', adminController.updateGameConfig);
router.patch('/withdrawals/:transactionId', adminController.approveWithdrawal);
router.post('/users/:userId/add-coins', adminController.addCoinsToUser);
router.post('/users/:userId/block', adminController.blockUser);
router.post('/users/:userId/unblock', adminController.unblockUser);
router.post('/rooms/:roomId/force-end', adminController.forceEndRoom);

module.exports = router;
