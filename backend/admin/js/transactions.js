const token = localStorage.getItem('gameHubToken');
const user = JSON.parse(localStorage.getItem('gameHubUser') || 'null');

if (!token || !user || user.role !== 'admin') {
  window.location.href = '/login.html';
}

const transactionsList = document.getElementById('adminTransactionsList');

const loadTransactions = async () => {
  const response = await fetch('/api/admin/transactions', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();

  if (!response.ok) {
    transactionsList.innerHTML = `<li>${data.message || 'Failed to load transactions'}</li>`;
    return;
  }

  transactionsList.innerHTML = '';
  data.transactions.forEach((tx) => {
    const li = document.createElement('li');
    li.textContent = `${tx.user?.username || 'NA'} | ${tx.type} | ${tx.amount} | ${tx.status}`;
    transactionsList.appendChild(li);
  });
};

loadTransactions();
