const express = require('express');
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/intent', protect, paymentController.createPaymentIntent);
router.post('/verify', protect, paymentController.verifyPayment);
router.post('/webhook/:provider', paymentController.paymentWebhook);

module.exports = router;
