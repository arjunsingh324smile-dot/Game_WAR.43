const user = JSON.parse(localStorage.getItem('gameHubUser') || 'null');

if (!user) {
  window.location.href = '/login.html';
}

const welcomeText = document.getElementById('welcomeText');
if (welcomeText && user) {
  welcomeText.textContent = `Welcome, ${user.username} (${user.role})`;
}
