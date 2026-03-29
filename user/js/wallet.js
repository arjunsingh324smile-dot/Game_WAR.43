const token = localStorage.getItem('gameHubToken');

if (!token) {
  window.location.href = '/login.html';
}

const walletBalance = document.getElementById('walletBalance');
const walletTxList = document.getElementById('walletTxList');
const walletMessage = document.getElementById('walletMessage');
const depositForm = document.getElementById('depositForm');
const verifyForm = document.getElementById('verifyForm');
const withdrawForm = document.getElementById('withdrawForm');

const setMessage = (message, isError = false) => {
  walletMessage.textContent = message;
  walletMessage.style.color = isError ? '#b91c1c' : '#166534';
};

const apiHeaders = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};

const loadWallet = async () => {
  const response = await fetch('/api/wallet', { headers: apiHeaders });
  const data = await response.json();

  if (!response.ok) {
    setMessage(data.message || 'Failed to load wallet', true);
    return;
  }

  walletBalance.textContent = `Balance: ${data.wallet?.balance ?? 0} coins`;
  walletTxList.innerHTML = '';
  (data.transactions || []).forEach((transaction) => {
    const li = document.createElement('li');
    li.textContent = `${transaction.type}: ${transaction.amount} (${transaction.status})`;
    walletTxList.appendChild(li);
  });
};

depositForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(depositForm);
  const amount = Number(formData.get('amount'));
  const provider = String(formData.get('provider') || 'mock');

  const response = await fetch('/api/payments/intent', {
    method: 'POST',
    headers: apiHeaders,
    body: JSON.stringify({ amount, provider }),
  });
  const data = await response.json();
  if (!response.ok) {
    setMessage(data.message || 'Payment intent failed', true);
    return;
  }

  const reference = data.intent?.transactionUuid || data.intent?.purchase_order_id || data.intent?.reference;
  setMessage(
    `Intent created (${provider}). Reference: ${reference}. Complete provider flow, then verify with same reference.`
  );

  const verifyRefInput = verifyForm.querySelector('input[name="reference"]');
  const verifyAmountInput = verifyForm.querySelector('input[name="amount"]');
  const verifyProviderInput = verifyForm.querySelector('select[name="provider"]');
  verifyRefInput.value = reference || '';
  verifyAmountInput.value = amount;
  verifyProviderInput.value = provider;

  depositForm.reset();
});

verifyForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(verifyForm);
  const amount = Number(formData.get('amount'));
  const provider = String(formData.get('provider') || 'mock');
  const reference = String(formData.get('reference') || '').trim();

  const response = await fetch('/api/payments/verify', {
    method: 'POST',
    headers: apiHeaders,
    body: JSON.stringify({
      amount,
      provider,
      reference,
      pidx: provider === 'khalti' ? `demo-${reference}` : undefined,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    setMessage(data.message || 'Payment verification failed', true);
    return;
  }

  setMessage('Payment verified and wallet credited');
  verifyForm.reset();
  loadWallet();
});

withdrawForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const amount = Number(new FormData(withdrawForm).get('amount'));
  const response = await fetch('/api/wallet/withdraw', {
    method: 'POST',
    headers: apiHeaders,
    body: JSON.stringify({ amount }),
  });
  const data = await response.json();
  if (!response.ok) {
    setMessage(data.message || 'Withdrawal request failed', true);
    return;
  }

  setMessage('Withdrawal requested');
  withdrawForm.reset();
  loadWallet();
});

loadWallet();
