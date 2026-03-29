const token = localStorage.getItem('gameHubToken');
const user = JSON.parse(localStorage.getItem('gameHubUser') || 'null');

if (!token || !user || user.role !== 'admin') {
  window.location.href = '/login.html';
}

const usersList = document.getElementById('adminUsersList');

const loadUsers = async () => {
  const response = await fetch('/api/admin/users', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();

  if (!response.ok) {
    usersList.innerHTML = `<li>${data.message || 'Failed to load users'}</li>`;
    return;
  }

  usersList.innerHTML = '';
  data.users.forEach((u) => {
    const li = document.createElement('li');
    li.textContent = `${u.username} (${u.email}) role: ${u.role}`;
    usersList.appendChild(li);
  });
};

loadUsers();
