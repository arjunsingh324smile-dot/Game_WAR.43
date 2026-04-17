/* =========================================================
   GAME HUB — Shared Utilities
   by UPENDRA LABS
   ========================================================= */

/* ─── Toast System ─── */
const Toast = {
  _container: null,

  _getContainer() {
    if (!this._container) {
      this._container = document.createElement('div');
      this._container.className = 'toast-container';
      document.body.appendChild(this._container);
    }
    return this._container;
  },

  show(message, type = 'info', duration = 3000) {
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ'}</span>
      <span class="toast-text">${message}</span>
      <div class="toast-progress" style="animation-duration:${duration}ms"></div>
    `;
    this._getContainer().appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  success(msg, dur) { this.show(msg, 'success', dur); },
  error(msg, dur) { this.show(msg, 'error', dur); },
  warning(msg, dur) { this.show(msg, 'warning', dur); },
  info(msg, dur) { this.show(msg, 'info', dur); }
};

/* ─── Mode Manager (Dark / Light / Neon) ─── */
const ModeManager = {
  MODES: ['dark', 'light', 'neon'],

  init() {
    const saved = localStorage.getItem('ghMode') || 'dark';
    this.apply(saved);
    this._buildToggle();
  },

  apply(mode) {
    if (!this.MODES.includes(mode)) mode = 'dark';
    document.documentElement.setAttribute('data-mode', mode);
    localStorage.setItem('ghMode', mode);
    this._updateToggle(mode);
  },

  get() {
    return localStorage.getItem('ghMode') || 'dark';
  },

  _buildToggle() {
    const existing = document.querySelector('.mode-toggle-group');
    if (!existing) return;
    existing.innerHTML = '';
    this.MODES.forEach(m => {
      const btn = document.createElement('button');
      btn.textContent = m.charAt(0).toUpperCase() + m.slice(1);
      btn.dataset.mode = m;
      btn.addEventListener('click', () => this.apply(m));
      existing.appendChild(btn);
    });
    this._updateToggle(this.get());
  },

  _updateToggle(activeMode) {
    document.querySelectorAll('.mode-toggle-group button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === activeMode);
    });
  }
};

/* ─── Sound Manager ─── */
const SoundManager = {
  _ctx: null,
  _volume: 0.5,
  _muted: false,
  _bgMusic: null,
  _bgMusicEl: null,
  _generatedMusicTimer: null,
  _autoplayFallbackBound: false,

  init() {
    this._volume = parseFloat(localStorage.getItem('ghSoundVol') || '0.5');
    this._muted = localStorage.getItem('ghSoundMuted') === 'true';
  },

  _getCtx() {
    if (!this._ctx) {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this._ctx.state === 'suspended') this._ctx.resume();
    return this._ctx;
  },

  setVolume(v) {
    this._volume = Math.max(0, Math.min(1, v));
    localStorage.setItem('ghSoundVol', this._volume);
    if (this._bgMusicEl) this._bgMusicEl.volume = this._volume * 0.3;
  },

  getVolume() { return this._volume; },

  setMuted(m) {
    this._muted = m;
    localStorage.setItem('ghSoundMuted', m);
    if (this._bgMusicEl) this._bgMusicEl.muted = m;
    if (!m) this.autoStartBgMusic();
  },

  isMuted() { return this._muted; },

  _tone(freq, dur = 0.08, type = 'sine', vol = 1) {
    if (this._muted) return;
    try {
      const ctx = this._getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      const finalVol = this._volume * vol * 0.05;
      gain.gain.setValueAtTime(finalVol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch(e) {}
  },

  play(name) {
    const sounds = {
      click:    () => this._tone(600, 0.05, 'sine', 0.6),
      move:     () => this._tone(420, 0.07, 'triangle', 0.5),
      win:      () => { this._tone(660, 0.1, 'square', 0.7); setTimeout(() => this._tone(880, 0.15, 'square', 0.7), 100); setTimeout(() => this._tone(1100, 0.2, 'square', 0.7), 220); },
      winninggame: () => { this._tone(523, 0.12, 'sine', 0.8); setTimeout(() => this._tone(659, 0.12, 'sine', 0.8), 120); setTimeout(() => this._tone(784, 0.12, 'sine', 0.8), 240); setTimeout(() => this._tone(1047, 0.2, 'sine', 0.9), 360); },
      lose:     () => { this._tone(300, 0.12, 'sawtooth', 0.5); setTimeout(() => this._tone(200, 0.18, 'sawtooth', 0.5), 120); },
      draw:     () => { this._tone(440, 0.1, 'sine', 0.4); setTimeout(() => this._tone(440, 0.1, 'sine', 0.4), 150); },
      dice:     () => { for(let i=0;i<4;i++) setTimeout(() => this._tone(300+i*80, 0.04, 'square', 0.3), i*50); },
      coin:     () => { this._tone(1200, 0.06, 'sine', 0.5); setTimeout(() => this._tone(1500, 0.08, 'sine', 0.5), 70); },
      snake:    () => { this._tone(400, 0.15, 'sawtooth', 0.4); setTimeout(() => this._tone(250, 0.2, 'sawtooth', 0.4), 100); },
      ladder:   () => { this._tone(500, 0.08, 'sine', 0.5); setTimeout(() => this._tone(700, 0.08, 'sine', 0.5), 80); setTimeout(() => this._tone(900, 0.1, 'sine', 0.5), 160); },
      notify:   () => this._tone(800, 0.1, 'sine', 0.3),
      kill:     () => { this._tone(200, 0.1, 'square', 0.6); setTimeout(() => this._tone(150, 0.15, 'square', 0.6), 80); },
      newgame:  () => { this._tone(523, 0.08, 'sine', 0.5); setTimeout(() => this._tone(659, 0.08, 'sine', 0.5), 100); setTimeout(() => this._tone(784, 0.12, 'sine', 0.5), 200); }
    };
    if (sounds[name]) sounds[name]();
  },

  playBgMusic(src) {
    if (!src) return;
    if (this._bgMusicEl && this._bgMusicEl.src && this._bgMusicEl.src.includes(src)) {
      this._bgMusicEl.muted = this._muted;
      this._bgMusicEl.volume = this._volume * 0.3;
      this._bgMusicEl.loop = localStorage.getItem('ghMusicLoop') !== 'false';
      this._bgMusicEl.play().catch(() => {});
      return;
    }
    this.stopBgMusic();
    this._bgMusicEl = new Audio(src);
    this._bgMusicEl.loop = localStorage.getItem('ghMusicLoop') !== 'false';
    this._bgMusicEl.volume = this._volume * 0.3;
    this._bgMusicEl.muted = this._muted;
    this._bgMusicEl.play().catch(() => {});
  },

  stopBgMusic() {
    if (this._generatedMusicTimer) {
      clearTimeout(this._generatedMusicTimer);
      this._generatedMusicTimer = null;
    }
    if (this._bgMusicEl) {
      this._bgMusicEl.pause();
      this._bgMusicEl.currentTime = 0;
      this._bgMusicEl = null;
    }
  },

  getPreferredMusic() {
    const gamePref = localStorage.getItem('ghGameMusic');
    const globalPref = localStorage.getItem('ghBgMusic');
    return gamePref !== null ? gamePref : (globalPref || '');
  },

  setPreferredMusic(value) {
    localStorage.setItem('ghGameMusic', value);
    localStorage.setItem('ghBgMusic', value);
  },

  // Play winning game notification with sound and visual
  notifyWinningGame(playerName = 'You', message = 'Game Won!') {
    if (!this._muted) {
      this.play('winninggame');
    }
    Toast.success(`🎉 ${playerName}! ${message}`, 5000);
  },

  // Auto start background music if enabled
  autoStartBgMusic() {
    const selected = this.getPreferredMusic();
    if (this._muted || !selected) {
      this.stopBgMusic();
      return;
    }

    if (selected === 'generated' || selected === 'auto') {
      if (this._generatedMusicTimer) return;
      if (this._bgMusicEl) this.stopBgMusic();
      this._playGeneratedMusic();
      this._ensureAutoplayFallback();
      return;
    }

    this.playBgMusic(selected);
    this._ensureAutoplayFallback();
  },

  _ensureAutoplayFallback() {
    if (this._autoplayFallbackBound) return;
    this._autoplayFallbackBound = true;

    const retry = () => {
      this.autoStartBgMusic();
      const hasSelection = !!this.getPreferredMusic();
      if (this._muted || !hasSelection || this._bgMusicEl || this._generatedMusicTimer) {
        document.removeEventListener('pointerdown', retry);
        document.removeEventListener('keydown', retry);
        this._autoplayFallbackBound = false;
      }
    };

    document.addEventListener('pointerdown', retry, { once: false });
    document.addEventListener('keydown', retry, { once: false });
  },

  // Generate ambient background music using Web Audio API
  _playGeneratedMusic() {
    if (this._muted) return;
    try {
      const ctx = this._getCtx();
      const now = ctx.currentTime;

      // Create ambient pad with slight variations
      const notes = [261.63, 329.63, 392.00, 523.25]; // C, E, G, C
      const randomNote = notes[Math.floor(Math.random() * notes.length)];

      // Create a soft pad sound
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(randomNote, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, now);

      const baseVol = this._volume * 0.1;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(baseVol, now + 0.5);
      gain.gain.linearRampToValueAtTime(baseVol * 0.5, now + 2.5);
      gain.gain.linearRampToValueAtTime(0.001, now + 3);

      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start(now);
      oscillator.stop(now + 3);

      // Schedule next note
      this._generatedMusicTimer = setTimeout(() => this._playGeneratedMusic(), 2500);
    } catch(e) {}
  }
};

/* ─── Auth Helper ─── */
const AuthHelper = {
  TOKEN_KEY: 'gameHubToken',
  USER_KEY: 'gameHubUser',

  saveAuth(token, user) {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  },

  getToken() { return localStorage.getItem(this.TOKEN_KEY); },

  getUser() {
    try { return JSON.parse(localStorage.getItem(this.USER_KEY)); } catch { return null; }
  },

  getRole() {
    const u = this.getUser();
    return u ? u.role : 'guest';
  },

  isLoggedIn() { return !!this.getToken(); },

  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    window.location.href = '/login.html';
  },
  requireAuth(allowedRoles) {
    if (!this.isLoggedIn()) {
      window.location.href = '/login.html';
      return false;
    }
    if (allowedRoles && !allowedRoles.includes(this.getRole())) {
      window.location.href = '/';
      return false;
    }
    return true;
  },

  async apiCall(url, options = {}) {
    const token = this.getToken();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const resp = await fetch(url, { ...options, headers });
    if (resp.status === 401) {
      this.logout();
      return null;
    }
    return resp;
  }
};

/* ─── Full Screen Helper ─── */
const FullScreenHelper = {
  toggle(element) {
    if (!document.fullscreenElement) {
      (element || document.documentElement).requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  },

  isFullscreen() {
    return !!document.fullscreenElement;
  }
};

/* ─── Board Theme Manager ─── */
const BoardThemeManager = {
  THEMES: ['classic', 'wooden', 'neon', 'ocean', 'royal'],

  get() { return localStorage.getItem('ghBoardTheme') || 'classic'; },

  set(theme) {
    if (!this.THEMES.includes(theme)) theme = 'classic';
    localStorage.setItem('ghBoardTheme', theme);
    this.apply(theme);
  },

  apply(theme) {
    const el = document.querySelector('.game-board-container');
    if (!el) return;
    this.THEMES.forEach(t => el.classList.remove(`board-${t}`));
    el.classList.add(`board-${theme || this.get()}`);
  }
};

/* ─── Settings Modal ─── */
const SettingsModal = {
  _overlay: null,

  open() {
    if (this._overlay) { this._overlay.classList.add('active'); return; }
    const mode = ModeManager.get();
    const boardTheme = BoardThemeManager.get();
    const volume = SoundManager.getVolume();
    const muted = SoundManager.isMuted();

    this._overlay = document.createElement('div');
    this._overlay.className = 'modal-overlay active';
    this._overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2>⚙ Settings</h2>
          <button class="modal-close" id="settingsClose">✕</button>
        </div>

        <div class="settings-section">
          <h3>Appearance</h3>
          <div class="settings-row">
            <label>Screen Mode</label>
            <select class="form-select" id="set-mode" style="width:130px">
              <option value="dark" ${mode==='dark'?'selected':''}>🌙 Dark</option>
              <option value="light" ${mode==='light'?'selected':''}>☀️ Light</option>
              <option value="neon" ${mode==='neon'?'selected':''}>✨ Neon</option>
            </select>
          </div>
          <div class="settings-row">
            <label>Accent Color</label>
            <input type="color" id="set-accent" value="${localStorage.getItem('ghAccentColor') || '#6366f1'}" />
          </div>
          <div class="settings-row">
            <label>Board Design</label>
            <select class="form-select" id="set-board" style="width:130px">
              ${BoardThemeManager.THEMES.map(t => `<option value="${t}" ${boardTheme===t?'selected':''}>${t.charAt(0).toUpperCase()+t.slice(1)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="settings-section">
          <h3>Sound & Music</h3>
          <div class="settings-row">
            <label>Sound Effects</label>
            <label class="toggle">
              <input type="checkbox" id="set-sfx" ${!muted?'checked':''} />
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="settings-row">
            <label>Volume</label>
            <input type="range" id="set-volume" min="0" max="100" value="${Math.round(volume*100)}" />
          </div>
          <div class="settings-row">
            <label>Background Music</label>
            <select class="form-select" id="set-music" style="width:150px">
              <option value="">None</option>
              <option value="/assets/sounds/music/track1.mp3">Track 1</option>
              <option value="/assets/sounds/music/track2.mp3">Track 2</option>
              <option value="/assets/sounds/music/track3.mp3">Track 3</option>
              <option value="auto">🎵 Auto (Random)</option>
            </select>
          </div>
          <div class="settings-row">
            <label>Auto Music during Gameplay</label>
            <label class="toggle">
              <input type="checkbox" id="set-auto-music" ${localStorage.getItem('ghAutoMusic')==='true'?'checked':''} />
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>

        <div class="settings-section">
          <h3>About</h3>
          <p class="text-sm text-muted">Game Hub by UPENDRA LABS<br>Version 1.0.0</p>
        </div>
      </div>
    `;

    document.body.appendChild(this._overlay);
    const savedMusic = SoundManager.getPreferredMusic();
    const musicSelect = this._overlay.querySelector('#set-music');
    if (musicSelect) musicSelect.value = savedMusic;

    // Events
    this._overlay.querySelector('#settingsClose').addEventListener('click', () => this.close());
    this._overlay.addEventListener('click', e => { if (e.target === this._overlay) this.close(); });

    this._overlay.querySelector('#set-mode').addEventListener('change', e => ModeManager.apply(e.target.value));
    this._overlay.querySelector('#set-accent').addEventListener('input', e => {
      document.documentElement.style.setProperty('--custom-accent-color', e.target.value);
      document.documentElement.setAttribute('data-custom-accent', '');
      localStorage.setItem('ghAccentColor', e.target.value);
    });
    this._overlay.querySelector('#set-board').addEventListener('change', e => BoardThemeManager.set(e.target.value));
    this._overlay.querySelector('#set-sfx').addEventListener('change', e => SoundManager.setMuted(!e.target.checked));
    this._overlay.querySelector('#set-volume').addEventListener('input', e => SoundManager.setVolume(e.target.value / 100));
    this._overlay.querySelector('#set-music').addEventListener('change', e => {
      const selected = e.target.value;
      SoundManager.setPreferredMusic(selected);
      if (selected) SoundManager.autoStartBgMusic();
      else SoundManager.stopBgMusic();
    });
    this._overlay.querySelector('#set-auto-music').addEventListener('change', e => {
      localStorage.setItem('ghAutoMusic', e.target.checked);
    });
  },

  close() {
    if (this._overlay) { this._overlay.classList.remove('active'); }
  }
};

/* ─── Navigation Builder ─── */
const NavBuilder = {
  build() {
    const topbar = document.querySelector('.topbar');
    if (!topbar) return;

    const role = AuthHelper.getRole();
    const user = AuthHelper.getUser();
    const isLoggedIn = AuthHelper.isLoggedIn();
    const currentPath = window.location.pathname;
    const isHomePage = currentPath === '/' || currentPath === '/index.html';

    // Brand
    const brand = topbar.querySelector('.topbar-brand');
    if (brand) {
      brand.innerHTML = `
        <div class="brand-icon">GH</div>
        <div>
          <h1 class="text-gradient">Game Hub</h1>
          <small>by UPENDRA LABS</small>
        </div>
      `;
      brand.href = '/';
    }

    // Nav links
    const nav = topbar.querySelector('.topbar-nav');
    if (nav) {
      let links = '';
      if (isHomePage) {
        links = `
          <a href="/">Home</a>
          <a href="/games.html">Games</a>
          <a href="/rules.html">Rules</a>
          <a href="/terms.html">Terms</a>
        `;
      } else if (role === 'admin') {
        links = `
          <a href="/admin/dashboard.html">Dashboard</a>
          <a href="/admin/users.html">Users</a>
          <a href="/admin/transactions.html">Transactions</a>
          <a href="/admin/economy.html">Economy</a>
          <a href="/admin/config.html">Config</a>
        `;
      } else if (role === 'user') {
        links = `
          <a href="/user/dashboard.html">Dashboard</a>
          <a href="/user/wallet.html">Wallet</a>
          <a href="/games.html">Games</a>
          <a href="/user/create-room.html">Create Room</a>
        `;
      } else {
        links = `
          <a href="/">Home</a>
          <a href="/games.html">Games</a>
          <a href="/rules.html">Rules</a>
          <a href="/terms.html">Terms</a>
        `;
      }
      nav.innerHTML = links;

      // Highlight active
      const current = window.location.pathname;
      nav.querySelectorAll('a').forEach(a => {
        if (a.getAttribute('href') === current) a.classList.add('active');
      });
    }

    // Actions area
    const actions = topbar.querySelector('.topbar-actions');
    if (actions) {
      let actionsHTML = '';

      // Coin badge for logged-in users
      if (isLoggedIn && role !== 'guest') {
        const coinBalance = user?.coins || 0;
        actionsHTML += `<div class="coin-badge" id="topbarCoins"><span class="coin-icon">🪙</span><span id="coinCount">${coinBalance}</span></div>`;
      }

      // Mode toggle
      actionsHTML += `<div class="mode-toggle-group"></div>`;

      // Settings icon
      actionsHTML += `<button class="btn-icon btn-ghost" id="settingsBtn" title="Settings">⚙</button>`;

      // Auth buttons
      if (isLoggedIn) {
        let avatar = role === 'admin' ? '👑' : '👤';
        let badge = isHomePage ? '' : (role === 'admin' ? '<span style="font-size: 0.7em; background: rgba(255, 215, 0, 0.2); color: gold; padding: 2px 6px; border-radius: 10px; margin-left: 5px;">Admin</span>' : '');
        actionsHTML += `
          <div class="user-profile-nav" style="display: flex; align-items: center; gap: 8px; margin-right: 15px;">
            <div class="avatar" style="font-size: 1.5rem; background: rgba(255,255,255,0.1); border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.2);">
              ${avatar}
            </div>
            <div class="user-info" style="display: flex; flex-direction: column; justify-content: center; line-height: 1.2;">
              <span style="font-weight: 600; font-size: 0.95rem;">${user?.username || 'User'}</span>
              <span style="font-size: 0.8rem; color: var(--text-muted);">${user?.email || ''} ${badge}</span>
            </div>
          </div>
          ${isHomePage ? `<a href="${role === 'admin' ? '/admin/dashboard.html' : '/user/dashboard.html'}" class="btn btn-sm btn-primary">Open Dashboard</a>` : ''}
          <button class="btn btn-sm btn-ghost" id="logoutBtn" style="color: #ff4757;">Logout ↗</button>
        `;
      } else {
        actionsHTML += `<a href="/login.html" class="btn btn-sm btn-primary">Login</a>`;
      }

      actions.innerHTML = actionsHTML;

      // Event listeners
      const settingsBtn = actions.querySelector('#settingsBtn');
      if (settingsBtn) settingsBtn.addEventListener('click', () => SettingsModal.open());

      const logoutBtn = actions.querySelector('#logoutBtn');
      if (logoutBtn) logoutBtn.addEventListener('click', () => AuthHelper.logout());
    }
  },

  async updateCoinBalance() {
    if (!AuthHelper.isLoggedIn()) return;
    try {
      const resp = await AuthHelper.apiCall('/api/wallet');
      if (resp && resp.ok) {
        const data = await resp.json();
        const el = document.getElementById('coinCount');
        if (el && data.wallet) el.textContent = data.wallet.balance;
      }
    } catch(e) {}
  }
};

/* ─── Confetti Effect ─── */
function showConfetti(count = 50) {
  const colors = ['#6366f1', '#a855f7', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#00ffaa'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = (2 + Math.random() * 2) + 's';
    piece.style.animationDelay = Math.random() * 0.5 + 's';
    piece.style.width = (6 + Math.random() * 8) + 'px';
    piece.style.height = (6 + Math.random() * 8) + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 4000);
  }
}

/* ─── Fake Online Players (for testing) ─── */
const FakeOnlinePlayers = {
  names: [
    'ShadowKing', 'NeonWolf', 'PixelMaster', 'GamerzBoy', 'LightningBolt',
    'DarkPhoenix', 'StarSlayer', 'MysticRider', 'ThunderStrike', 'CyberNinja',
    'CosmicDuke', 'IronValley', 'BlazeFury', 'VortexHero', 'EchoStorm',
    'PrismWalker', 'NovaFlare', 'TurboShark', 'ArcticFox', 'CrimsonTide'
  ],

  getRandomList(count = 8) {
    const shuffled = [...this.names].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count).map(name => ({
      username: name,
      status: Math.random() > 0.3 ? 'online' : 'in-game'
    }));
  }
};

/* ─── Initialize Everything ─── */
function initGameHub() {
  const path = window.location.pathname;
  const isHomePage = path === '/' || path === '/index.html';
  const role = AuthHelper.getRole();

  if (isHomePage && AuthHelper.isLoggedIn()) {
    if (role === 'admin') {
      window.location.replace('/admin/dashboard.html');
      return;
    }
    if (role === 'user') {
      window.location.replace('/user/dashboard.html');
      return;
    }
  }

  ModeManager.init();
  SoundManager.init();
  NavBuilder.build();
  ModeManager._buildToggle();

  // Restore custom accent
  const accent = localStorage.getItem('ghAccentColor');
  if (accent) {
    document.documentElement.style.setProperty('--custom-accent-color', accent);
    document.documentElement.setAttribute('data-custom-accent', '');
  }

  // Restore bg music
  SoundManager.autoStartBgMusic();

  // Update coin balance if logged in
  if (AuthHelper.isLoggedIn()) {
    NavBuilder.updateCoinBalance();
  }
}

// Auto-init when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGameHub);
} else {
  initGameHub();
}
