const crypto = require('crypto');

const createMockPayment = ({ amount, currency = 'NPR', userId }) => {
  return {
    provider: 'mock',
    paymentId: `pay_${Date.now()}`,
    userId,
    amount,
    currency,
    status: 'initiated',
  };
};

const createEsewaIntent = ({ amount, transactionUuid }) => {
  return {
    provider: 'esewa',
    amount,
    transactionUuid,
    productCode: process.env.ESEWA_PRODUCT_CODE || 'EPAYTEST',
    successUrl: process.env.ESEWA_SUCCESS_URL || 'http://localhost:5000/user/wallet.html',
    failureUrl: process.env.ESEWA_FAILURE_URL || 'http://localhost:5000/user/wallet.html',
    gatewayUrl: process.env.ESEWA_GATEWAY_URL || 'https://rc-epay.esewa.com.np/api/epay/main/v2/form',
  };
};

const createKhaltiIntent = ({ amount, purchaseOrderId, purchaseOrderName }) => {
  return {
    provider: 'khalti',
    amount: amount * 100,
    purchase_order_id: purchaseOrderId,
    purchase_order_name: purchaseOrderName,
    return_url: process.env.KHALTI_RETURN_URL || 'http://localhost:5000/user/wallet.html',
    website_url: process.env.APP_BASE_URL || 'http://localhost:5000',
    khaltiApiUrl: process.env.KHALTI_API_URL || 'https://dev.khalti.com/api/v2/epayment/initiate/',
  };
};

const verifyEsewaSignature = ({ signature, signedFieldString }) => {
  const secret = process.env.ESEWA_SECRET || '';
  if (!secret || !signature || !signedFieldString) {
    return false;
  }

  const computed = crypto.createHmac('sha256', secret).update(signedFieldString).digest('base64');
  return computed === signature;
};

const verifyKhaltiWebhook = ({ payloadSignature }) => {
  const expected = process.env.KHALTI_WEBHOOK_SECRET;
  if (!expected) {
    return false;
  }
  return payloadSignature === expected;
};

module.exports = {
  createMockPayment,
  createEsewaIntent,
  createKhaltiIntent,
  verifyEsewaSignature,
  verifyKhaltiWebhook,
};
