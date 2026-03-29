const token = localStorage.getItem('gameHubToken');
const user = JSON.parse(localStorage.getItem('gameHubUser') || 'null');

if (!token || !user || user.role !== 'admin') {
  window.location.href = '/login.html';
}

const headers = {
  Authorization: `Bearer ${token}`,
};

const adminGamesList = document.getElementById('adminGamesList');

const loadActiveGames = async () => {
  if (!adminGamesList) {
    return;
  }

  const response = await fetch('/api/admin/active-games', { headers });
  const data = await response.json();
  if (!response.ok) {
    adminGamesList.innerHTML = `<li>${data.message || 'Failed to load active games'}</li>`;
    return;
  }

  adminGamesList.innerHTML = '';
  data.rooms.forEach((room) => {
    const li = document.createElement('li');
    li.textContent = `${room.code} | ${room.gameType} | ${room.status} | pool: ${room.prizePool}`;
    adminGamesList.appendChild(li);
  });
};

loadActiveGames();
