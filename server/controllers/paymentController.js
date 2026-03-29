const {
  createMockPayment,
  createEsewaIntent,
  createKhaltiIntent,
  verifyEsewaSignature,
  verifyKhaltiWebhook,
} = require('../config/payment');
const { addCoins } = require('../utils/coinManager');
const Transaction = require('../models/Transaction');

const createPaymentIntent = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount || 0);
    const provider = String(req.body.provider || 'mock').toLowerCase();
    if (amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    const reference = `GH-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    let intent;

    if (provider === 'esewa') {
      intent = createEsewaIntent({ amount, transactionUuid: reference });
    } else if (provider === 'khalti') {
      intent = createKhaltiIntent({
        amount,
        purchaseOrderId: reference,
        purchaseOrderName: `Game Hub Coins ${amount}`,
      });
    } else {
      intent = createMockPayment({ amount, userId: req.user._id });
      intent.reference = reference;
    }

    await Transaction.create({
      user: req.user._id,
      type: 'deposit',
      amount,
      status: 'pending',
      metadata: {
        provider,
        reference,
        intent,
      },
    });

    return res.status(201).json({ intent });
  } catch (error) {
    return next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount || 0);
    const provider = String(req.body.provider || 'mock').toLowerCase();
    const reference = String(req.body.reference || '');

    if (amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    const pendingTransaction = await Transaction.findOne({
      user: req.user._id,
      type: 'deposit',
      amount,
      status: 'pending',
      'metadata.reference': reference,
    }).sort({ createdAt: -1 });

    if (!pendingTransaction) {
      return res.status(404).json({ message: 'Matching pending payment not found' });
    }

    let isVerified = false;
    if (provider === 'esewa') {
      isVerified = verifyEsewaSignature({
        signature: req.body.signature,
        signedFieldString: req.body.signedFieldString,
      });
    } else if (provider === 'khalti') {
      isVerified = Boolean(req.body.pidx || req.body.transactionId);
    } else {
      isVerified = true;
    }

    if (!isVerified) {
      return res.status(400).json({ message: 'Payment verification failed' });
    }

    const wallet = await addCoins({
      userId: req.user._id,
      amount,
      type: 'deposit',
      status: 'completed',
      metadata: { source: `${provider}_verified`, reference },
    });

    pendingTransaction.status = 'completed';
    pendingTransaction.metadata = {
      ...pendingTransaction.metadata,
      verifiedAt: new Date().toISOString(),
      provider,
    };
    await pendingTransaction.save();

    return res.json({ message: 'Payment verified and coins added', wallet });
  } catch (error) {
    return next(error);
  }
};

const paymentWebhook = async (req, res, next) => {
  try {
    const provider = String(req.params.provider || '').toLowerCase();

    if (provider === 'khalti') {
      const payloadSignature = req.headers['x-webhook-secret'];
      if (!verifyKhaltiWebhook({ payloadSignature })) {
        return res.status(401).json({ message: 'Invalid webhook signature' });
      }
      return res.json({ ok: true, provider, message: 'Khalti webhook accepted (starter)' });
    }

    if (provider === 'esewa') {
      return res.json({ ok: true, provider, message: 'eSewa webhook accepted (starter)' });
    }

    return res.status(400).json({ message: 'Unsupported provider webhook' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createPaymentIntent,
  verifyPayment,
  paymentWebhook,
};
