const token = localStorage.getItem('gameHubToken');
if (!token) {
  window.location.href = '/login.html';
}

const createRoomForm = document.getElementById('createRoomForm');
const joinRoomForm = document.getElementById('joinRoomForm');
const createMessage = document.getElementById('createMessage');
const joinMessage = document.getElementById('joinMessage');

const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};

if (createRoomForm) {
  createRoomForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(createRoomForm);
    const payload = {
      gameType: formData.get('gameType'),
      mode: 'online',
      entryFee: Number(formData.get('entryFee')),
    };

    const response = await fetch('/api/rooms/create', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      createMessage.textContent = data.message || 'Failed to create room';
      return;
    }

    createMessage.textContent = `Room created: ${data.room.code} | Invite: ${data.inviteLink}`;
  });
}

if (joinRoomForm) {
  joinRoomForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = String(new FormData(joinRoomForm).get('code') || '').toUpperCase();

    const response = await fetch('/api/rooms/join', {
      method: 'POST',
      headers,
      body: JSON.stringify({ code }),
    });
    const data = await response.json();
    if (!response.ok) {
      joinMessage.textContent = data.message || 'Failed to join room';
      return;
    }

    joinMessage.textContent = `Joined room: ${data.room.code} | Invite: ${data.inviteLink}`;
  });
}
