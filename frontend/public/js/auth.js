const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authMessage = document.getElementById('authMessage');

const saveAuth = (payload) => {
  localStorage.setItem('gameHubToken', payload.token);
  localStorage.setItem('gameHubUser', JSON.stringify(payload.user));
};

const setMessage = (message, isError = false) => {
  if (!authMessage) {
    return;
  }
  authMessage.textContent = message;
  authMessage.style.color = isError ? '#b91c1c' : '#166534';
};

if (registerForm) {
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(registerForm);

    const body = {
      username: formData.get('username'),
      email: formData.get('email'),
      password: formData.get('password'),
    };

    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || 'Register failed', true);
      return;
    }

    saveAuth(data);
    setMessage('Registration successful. Redirecting...');
    window.location.href = '/user/dashboard.html';
  });
}

if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const identifier = String(
      formData.get('identifier') || formData.get('email') || formData.get('username') || ''
    ).trim();

    const body = {
      identifier,
      password: formData.get('password'),
    };

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || 'Login failed', true);
      return;
    }

    saveAuth(data);
    setMessage('Login successful. Redirecting...');
    if (data.user.role === 'admin') {
      window.location.href = '/admin/dashboard.html';
      return;
    }
    window.location.href = '/user/dashboard.html';
  });
}
