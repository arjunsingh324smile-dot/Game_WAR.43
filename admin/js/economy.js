const token = localStorage.getItem('gameHubToken');
const user = JSON.parse(localStorage.getItem('gameHubUser') || 'null');

if (!token || !user || user.role !== 'admin') {
  window.location.href = '/login.html';
}

const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};

const economySummary = document.getElementById('economySummary');
const economyTxList = document.getElementById('economyTxList');
const economyForm = document.getElementById('economyForm');
const economyMessage = document.getElementById('economyMessage');

const loadEconomy = async () => {
  const response = await fetch('/api/admin/economy', { headers });
  const data = await response.json();
  if (!response.ok) {
    economySummary.textContent = data.message || 'Failed to load economy';
    return;
  }

  const summary = data.walletSummary || {};
  economySummary.textContent = `Wallets: ${summary.walletCount || 0} | Total Balance: ${summary.totalBalance || 0} | Locked: ${summary.totalLockedBalance || 0}`;
  economyForm.elements.defaultCommissionPercent.value = data.defaultCommissionPercent ?? 10;

  economyTxList.innerHTML = '';
  (data.transactionSummary || []).forEach((item) => {
    const li = document.createElement('li');
    li.textContent = `${item._id}: total ${item.totalAmount} in ${item.count} tx`;
    economyTxList.appendChild(li);
  });
};

economyForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const percent = Number(economyForm.elements.defaultCommissionPercent.value);

  const response = await fetch('/api/admin/economy', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ defaultCommissionPercent: percent }),
  });
  const data = await response.json();

  if (!response.ok) {
    economyMessage.textContent = data.message || 'Failed to update economy';
    return;
  }

  economyMessage.textContent = 'Economy settings updated';
  await loadEconomy();
});

loadEconomy();
