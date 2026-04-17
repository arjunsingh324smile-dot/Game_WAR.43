/* =========================================================
   GAME SETUP SYSTEM — Universal Welcome & Mode Selection
   Used by all 6 games for consistent UI/UX
   by UPENDRA LABS
   ========================================================= */

const GameSetup = {
  // Available game modes
  MODES: {
    local: { name: 'Local Play', icon: '👥', desc: 'Play locally with friends' },
    computer: { name: 'vs Computer', icon: '🤖', desc: 'Play against AI' },
    match: { name: 'Match Series', icon: '🏆', desc: 'Play multiple games' },
    online: { name: 'Online', icon: '🌐', desc: 'Play online with players' }
  },

  // Music tracks available
  MUSIC_TRACKS: [
    { name: 'Aylex - Keep Pushing', file: '/assets/auto_sound/Aylex - Keep Pushing.mp3' },
    { name: 'DRIVE', file: '/assets/auto_sound/DRIVE.mp3' },
    { name: 'Lukrembo - Cheese', file: '/assets/auto_sound/Lukrembo - Cheese.mp3' },
    { name: 'Moavii - Downtown', file: '/assets/auto_sound/Moavii - Downtown.mp3' },
    { name: 'Priya Phool', file: '/assets/auto_sound/Priya Phool.mp3' },
    { name: 'Sakura-Girl', file: '/assets/auto_sound/Sakura-Girl.mp3' }
  ],

  // Create welcome screen overlay
  createWelcomeScreen(gameName, gameIcon, availableModes = ['local', 'computer', 'match', 'online'], callbacks = {}) {
    const overlay = document.createElement('div');
    overlay.id = 'game-welcome-overlay';
    overlay.className = 'welcome-overlay active';
    overlay.innerHTML = `
      <div class="welcome-modal">
        <div class="welcome-header">
          <div class="welcome-icon">${gameIcon}</div>
          <h1 class="welcome-title">Welcome to ${gameName}</h1>
          <p class="welcome-subtitle">Choose your game mode</p>
        </div>

        <div class="welcome-modes">
          ${availableModes.map(mode => {
            const modeInfo = this.MODES[mode];
            return `
              <button class="welcome-mode-btn" data-mode="${mode}">
                <span class="mode-icon">${modeInfo.icon}</span>
                <span class="mode-name">${modeInfo.name}</span>
                <span class="mode-desc">${modeInfo.desc}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="welcome-setup-panel" id="welcome-setup-panel" style="display:none;"></div>

        <div class="welcome-controls" style="display:flex;justify-content:center;">
          <button class="btn btn-ghost" id="welcomeBackBtn" style="display:none;">← Back</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    this._attachWelcomeHandlers(overlay, callbacks, gameName);
    return overlay;
  },

  _attachWelcomeHandlers(overlay, callbacks, gameName) {
    const modeButtons = overlay.querySelectorAll('.welcome-mode-btn');
    const setupPanel = overlay.querySelector('#welcome-setup-panel');
    const backBtn = overlay.querySelector('#welcomeBackBtn');

    const config = {
      players: 2,
      difficulty: 'basic',
      count: 3,
      seriesName: gameName,
      opponent: 'ai'
    };

    const demoFriends = ['Aarav', 'Sneha', 'Rohan', 'Priya'];

    const renderModePanel = (mode) => {
      modeButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
      setupPanel.style.display = 'block';
      backBtn.style.display = 'inline-flex';

      if (mode === 'local') {
        setupPanel.innerHTML = `
          <div class="welcome-music-section">
            <h3>👥 Local Play</h3>
            <p class="text-muted mb-sm" style="font-size:0.85rem;">Choose player count</p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:14px;">
              <button class="btn btn-secondary btn-local-count active" data-count="2">2 Players</button>
              <button class="btn btn-secondary btn-local-count" data-count="3">3 Players</button>
              <button class="btn btn-secondary btn-local-count" data-count="4">4 Players</button>
            </div>
            <button class="btn btn-primary btn-block" id="welcomeStartMode">Start Local Game</button>
          </div>
        `;

        setupPanel.querySelectorAll('.btn-local-count').forEach(btn => {
          btn.addEventListener('click', () => {
            setupPanel.querySelectorAll('.btn-local-count').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            config.players = parseInt(btn.dataset.count, 10);
          });
        });
      }

      if (mode === 'computer') {
        setupPanel.innerHTML = `
          <div class="welcome-music-section">
            <h3>🤖 vs Computer</h3>
            <p class="text-muted mb-sm" style="font-size:0.85rem;">Select AI difficulty</p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:14px;">
              <button class="btn btn-secondary btn-ai-diff active" data-diff="basic">Basic</button>
              <button class="btn btn-secondary btn-ai-diff" data-diff="friendly">Friendly</button>
              <button class="btn btn-secondary btn-ai-diff" data-diff="medium">Medium</button>
              <button class="btn btn-secondary btn-ai-diff" data-diff="hard">Hard</button>
            </div>
            <button class="btn btn-primary btn-block" id="welcomeStartMode">Start vs Computer</button>
          </div>
        `;

        setupPanel.querySelectorAll('.btn-ai-diff').forEach(btn => {
          btn.addEventListener('click', () => {
            setupPanel.querySelectorAll('.btn-ai-diff').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            config.difficulty = btn.dataset.diff;
          });
        });
      }

      if (mode === 'match') {
        setupPanel.innerHTML = `
          <div class="welcome-music-section">
            <h3>🏆 Match Series</h3>
            <div class="form-group mb-sm">
              <label class="form-label">Write a game name</label>
              <input id="welcome-series-name" class="form-input" value="${gameName} Series" />
            </div>
            <div class="form-group mb-sm">
              <label class="form-label">Enter number of games</label>
              <input id="welcome-series-count" class="form-input" type="number" min="1" placeholder="Auto from quick pick" />
            </div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:14px;">
              ${[3, 5, 7, 9, 13].map(n => `<button class="btn btn-secondary btn-series-count ${n === 3 ? 'active' : ''}" data-count="${n}">${n}</button>`).join('')}
            </div>
            <button class="btn btn-primary btn-block" id="welcomeStartMode">Start Match Series</button>
          </div>
        `;

        setupPanel.querySelectorAll('.btn-series-count').forEach(btn => {
          btn.addEventListener('click', () => {
            setupPanel.querySelectorAll('.btn-series-count').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            config.count = parseInt(btn.dataset.count, 10);
            const countInput = setupPanel.querySelector('#welcome-series-count');
            if (countInput) countInput.value = '';
          });
        });

        const countInput = setupPanel.querySelector('#welcome-series-count');
        if (countInput) {
          countInput.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            if (!Number.isNaN(val) && val > 0) {
              config.count = val;
              setupPanel.querySelectorAll('.btn-series-count').forEach(b => b.classList.remove('active'));
            }
          });
        }
      }

      if (mode === 'online') {
        const demoLink = `https://gamehub.local/invite/${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
        setupPanel.innerHTML = `
          <div class="welcome-music-section">
            <h3>🌐 Online</h3>
            <div class="form-group mb-sm">
              <label class="form-label">Generate Invite Link</label>
              <div style="display:flex;gap:8px;">
                <input id="welcome-online-link" class="form-input" value="${demoLink}" readonly />
                <button class="btn btn-secondary" id="welcome-generate-link">New</button>
              </div>
            </div>
            <div class="form-group mb-sm">
              <label class="form-label">Online Friends (Demo)</label>
              <div style="max-height:110px;overflow:auto;border:1px solid var(--border);border-radius:var(--radius);padding:8px;">
                ${demoFriends.map(name => `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 2px;"><span>🟢 ${name}</span><button class="btn btn-ghost btn-sm" style="padding:4px 8px;">Invite</button></div>`).join('')}
              </div>
            </div>
            <button class="btn btn-primary btn-block" id="welcomeStartMode">Enter Online Mode</button>
          </div>
        `;

        const genBtn = setupPanel.querySelector('#welcome-generate-link');
        const linkInput = setupPanel.querySelector('#welcome-online-link');
        if (genBtn && linkInput) {
          genBtn.addEventListener('click', () => {
            linkInput.value = `https://gamehub.local/invite/${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
          });
        }
      }

      const startBtn = setupPanel.querySelector('#welcomeStartMode');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          const callback = callbacks[mode];
          const payload = {
            mode,
            players: config.players,
            difficulty: config.difficulty,
            count: config.count,
            seriesName: setupPanel.querySelector('#welcome-series-name')?.value?.trim() || `${gameName} Series`,
            opponent: config.opponent,
            inviteLink: setupPanel.querySelector('#welcome-online-link')?.value || ''
          };
          if (callback) {
            this.closeWelcomeScreen(overlay);
            callback(payload);
          }
        });
      }
    };

    // Mode selection handlers
    modeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        renderModePanel(btn.dataset.mode);
      });
    });

    backBtn?.addEventListener('click', () => {
      modeButtons.forEach(btn => btn.classList.remove('active'));
      setupPanel.innerHTML = '';
      setupPanel.style.display = 'none';
      backBtn.style.display = 'none';
    });
  },

  closeWelcomeScreen(overlay = null) {
    const target = overlay || document.getElementById('game-welcome-overlay');
    if (target) {
      target.classList.remove('active');
      setTimeout(() => target.remove(), 300);
    }
  },

  // Show match series configuration
  showMatchConfig(gameName, onStart) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.id = 'match-config-modal';
    modal.innerHTML = `
      <div class="modal" style="max-width: 400px;">
        <div class="modal-header">
          <h2>🏆 ${gameName} Match Series</h2>
          <button class="modal-close" id="matchConfigClose">✕</button>
        </div>

        <div class="settings-section">
          <div class="settings-row">
            <label>Number of Games</label>
            <div style="display: flex; gap: 8px;">
              <button class="btn-match-count" data-count="1">1</button>
              <button class="btn-match-count" data-count="3">3</button>
              <button class="btn-match-count active" data-count="5">5</button>
              <button class="btn-match-count" data-count="7">7</button>
              <button class="btn-match-count" data-count="10">10</button>
            </div>
          </div>

          <div class="settings-row mt-md">
            <label>Opponent</label>
            <select class="form-select" id="match-opponent" style="width: 100%;">
              <option value="ai">🤖 Computer</option>
              <option value="local">👥 Local Player</option>
              <option value="online">🌐 Online Player</option>
            </select>
          </div>

          <div class="settings-row mt-md">
            <label>Difficulty (AI)</label>
            <select class="form-select" id="match-difficulty" style="width: 100%;">
              <option value="basic">Basic</option>
              <option value="friendly">Friendly</option>
              <option value="medium" selected>Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <button class="btn btn-primary btn-block mt-lg" id="match-start-btn">🎮 Start Match</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeBtn = modal.querySelector('#matchConfigClose');
    const startBtn = modal.querySelector('#match-start-btn');
    const countBtns = modal.querySelectorAll('.btn-match-count');
    let selectedCount = 5;
    let opponent = 'ai';
    let difficulty = 'medium';

    closeBtn.addEventListener('click', () => {
      modal.classList.remove('active');
      setTimeout(() => modal.remove(), 300);
    });

    countBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        countBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedCount = parseInt(btn.dataset.count);
      });
    });

    document.querySelector('#match-opponent').addEventListener('change', (e) => {
      opponent = e.target.value;
      document.querySelector('#match-difficulty').disabled = opponent !== 'ai';
    });

    document.querySelector('#match-difficulty').addEventListener('change', (e) => {
      difficulty = e.target.value;
    });

    startBtn.addEventListener('click', () => {
      modal.classList.remove('active');
      setTimeout(() => {
        modal.remove();
        if (onStart) onStart({ count: selectedCount, opponent, difficulty });
      }, 300);
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
      }
    });
  },

  // Show win notification
  showWinNotification(winner, score = null, gameType = 'single') {
    const notification = document.createElement('div');
    notification.className = 'win-notification';
    notification.innerHTML = `
      <div class="win-notification-content">
        <div class="win-icon">🎉</div>
        <h2 class="win-title">${winner} Wins!</h2>
        ${score ? `<p class="win-score">Score: ${score}</p>` : ''}
        <div class="win-animation"></div>
      </div>
    `;

    document.body.appendChild(notification);

    // Play winning sound
    SoundManager.play('winninggame');
    const winningWav = new Audio('/assets/winnigmatch.wav');
    winningWav.volume = SoundManager.getVolume() * 0.5;
    winningWav.play().catch(() => {});

    setTimeout(() => {
      notification.classList.add('show');
    }, 100);

    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 3500);
  },

  // Show music selector for in-game use
  showMusicSelector(parentSelector = '.game-sidebar') {
    const parent = document.querySelector(parentSelector);
    if (!parent) return;

    const musicSection = document.createElement('div');
    musicSection.className = 'card';
    musicSection.innerHTML = `
      <h4 class="mb-sm">🎵 Background Music</h4>
      <select id="game-music-select" class="form-select w-full" style="margin-bottom: 8px;">
        <option value="">🔇 No Music</option>
        <option value="generated">🎵 Auto Ambient</option>
        ${this.MUSIC_TRACKS.map((track, idx) => 
          `<option value="${track.file}">${track.name}</option>`
        ).join('')}
      </select>
      <label style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem;">
        <input type="checkbox" id="game-music-loop" checked />
        Loop Music
      </label>
    `;

    parent.insertBefore(musicSection, parent.firstChild);

    const select = musicSection.querySelector('#game-music-select');
    const loopCheckbox = musicSection.querySelector('#game-music-loop');

    // Load saved preference
    const saved = SoundManager.getPreferredMusic();
    select.value = saved;
    if (saved) {
      SoundManager.autoStartBgMusic();
    } else {
      SoundManager.stopBgMusic();
    }

    // Handle changes
    select.addEventListener('change', (e) => {
      const selected = e.target.value;
      SoundManager.setPreferredMusic(selected);
      if (selected) {
        SoundManager.autoStartBgMusic();
      } else {
        SoundManager.stopBgMusic();
      }
    });

    loopCheckbox.addEventListener('change', (e) => {
      localStorage.setItem('ghMusicLoop', e.target.checked);
      if (SoundManager._bgMusicEl) {
        SoundManager._bgMusicEl.loop = e.target.checked;
      }
    });
  },

  // Play welcome screen with automatic music start
  playWelcomeWithMusic(gameName, gameIcon, availableModes, callbacks) {
    return this.createWelcomeScreen(gameName, gameIcon, availableModes, callbacks);
  },

  attachGameStatusBar(parentSelector = '.game-main') {
    const parent = document.querySelector(parentSelector);
    if (!parent || parent.querySelector('.game-setup-status')) return null;

    const status = document.createElement('div');
    status.className = 'status-bar game-setup-status';
    status.style.marginBottom = '12px';
    status.innerHTML = '<span class="status-dot"></span><span id="gameSetupStatusText">Game setup: Not selected</span>';

    const header = parent.querySelector('.game-header');
    if (header && header.nextSibling) parent.insertBefore(status, header.nextSibling);
    else parent.prepend(status);

    return status;
  },

  updateGameStatus(text) {
    const el = document.getElementById('gameSetupStatusText');
    if (el) el.textContent = text;
  },

  applySetupStatus(config = {}) {
    const modeMap = {
      local: 'Local',
      computer: 'Computer',
      match: 'Match Series',
      online: 'Online',
      demo: 'Local',
      ai: 'Computer',
      human: 'Local'
    };

    const modeName = modeMap[config.mode] || config.mode || 'Local';
    const parts = [`Mode: ${modeName}`];
    if (config.players) parts.push(`Players: ${config.players}`);
    if (config.difficulty && (modeName === 'Computer' || config.mode === 'match')) parts.push(`AI: ${config.difficulty}`);
    if (config.count && config.mode === 'match') parts.push(`Games: ${config.count}`);
    this.updateGameStatus(parts.join(' | '));
  },

  hideSetupControls(selectors = []) {
    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        el.style.display = 'none';
      });
    });
  },

  // Hide board until game mode is selected
  hideGameUntilReady(gameElementId = 'boardContainer') {
    const el = document.getElementById(gameElementId);
    if (el) el.style.opacity = '0.2';
  },

  // Show game board
  showGameBoard(gameElementId = 'boardContainer') {
    const el = document.getElementById(gameElementId);
    if (el) el.style.opacity = '1';
  },

  // Show match results screen
  showMatchResults(gameName, matchData) {
    const resultsModal = document.createElement('div');
    resultsModal.className = 'match-results-overlay';
    resultsModal.innerHTML = `
      <div class="match-results-modal">
        <div class="results-header">
          <h2>🏆 Match Complete!</h2>
          <p>${gameName} Series</p>
        </div>

        <div class="results-scorecard">
          <div class="player-result">
            <div class="player-name">${matchData.player1.name}</div>
            <div class="player-score">${matchData.player1.wins}</div>
            <div class="player-label">Wins</div>
          </div>
          
          <div class="match-divider">VS</div>
          
          <div class="player-result">
            <div class="player-name">${matchData.player2.name}</div>
            <div class="player-score">${matchData.player2.wins}</div>
            <div class="player-label">Wins</div>
          </div>
        </div>

        <div class="match-winner ${matchData.winner === matchData.player1.name ? 'player1' : 'player2'}">
          <div class="winner-icon">👑</div>
          <div class="winner-text">${matchData.winner} Wins the Series!</div>
        </div>

        <div class="match-stats">
          <div class="stat-item">
            <span class="stat-label">Games Played:</span>
            <span class="stat-value">${matchData.gamesPlayed}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Total Games:</span>
            <span class="stat-value">${matchData.totalGames}</span>
          </div>
        </div>

        <button class="btn btn-primary btn-lg" onclick="document.querySelector('.match-results-overlay').remove(); location.reload();">
          Play Again
        </button>
      </div>
    `;

    document.body.appendChild(resultsModal);
    setTimeout(() => resultsModal.classList.add('active'), 50);

    // Play celebration sound
    SoundManager.play('winninggame');
    const celebrationAudio = new Audio('/assets/winnigmatch.wav');
    celebrationAudio.volume = SoundManager.getVolume() * 0.7;
    celebrationAudio.play().catch(() => {});
  }
};

// Match Manager - Tracks match series across games
const MatchManager = {
  state: {
    isMatchMode: false,
    currentMatch: null,
    gameCount: 0,
    currentGame: 0,
    player1Wins: 0,
    player2Wins: 0,
    player1Name: 'Player 1',
    player2Name: 'Player 2'
  },

  // Initialize match series
  startMatch(gameName, config) {
    this.state.isMatchMode = true;
    this.state.currentMatch = gameName;
    this.state.gameCount = config.count || 5;
    this.state.currentGame = 0;
    this.state.player1Wins = 0;
    this.state.player2Wins = 0;
    this.state.player1Name = config.player1Name || 'Player 1';
    this.state.player2Name = config.player2Name || 'Player 2';

    this.updateMatchDisplay();
  },

  // Record game result
  recordGameResult(winner) {
    if (!this.state.isMatchMode) return;

    this.state.currentGame++;
    if (winner === 'player1' || winner === this.state.player1Name) {
      this.state.player1Wins++;
    } else if (winner === 'player2' || winner === this.state.player2Name) {
      this.state.player2Wins++;
    }

    this.updateMatchDisplay();

    // Check if series is complete
    if (this.state.currentGame >= this.state.gameCount) {
      this.endMatch();
    }
  },

  // Update match display in game UI
  updateMatchDisplay() {
    let matchDisplay = document.querySelector('.match-score-display');
    if (!matchDisplay) {
      matchDisplay = document.createElement('div');
      matchDisplay.className = 'match-score-display';
      document.body.appendChild(matchDisplay);
    }

    const isSeriesWon = this.state.player1Wins > this.state.gameCount / 2 || 
                        this.state.player2Wins > this.state.gameCount / 2;

    matchDisplay.innerHTML = `
      <div class="match-header">
        <span class="match-title">🏆 ${this.state.currentMatch}</span>
        <span class="match-series">${this.state.currentGame}/${this.state.gameCount}</span>
      </div>
      <div class="match-scores">
        <div class="match-player">
          <span class="player-name">${this.state.player1Name}</span>
          <span class="player-wins">${this.state.player1Wins}</span>
        </div>
        <div class="match-vs">VS</div>
        <div class="match-player">
          <span class="player-name">${this.state.player2Name}</span>
          <span class="player-wins">${this.state.player2Wins}</span>
        </div>
      </div>
      ${isSeriesWon ? '<div class="match-series-won">Series Leader!</div>' : ''}
    `;

    matchDisplay.style.display = 'block';
    if (isSeriesWon) {
      matchDisplay.classList.add('highlight');
    }
  },

  // End match series
  endMatch() {
    this.state.isMatchMode = false;
    const winner = this.state.player1Wins > this.state.player2Wins ? 
                   this.state.player1Name : this.state.player2Name;

    const results = {
      winner,
      player1: { name: this.state.player1Name, wins: this.state.player1Wins },
      player2: { name: this.state.player2Name, wins: this.state.player2Wins },
      gamesPlayed: this.state.currentGame,
      totalGames: this.state.gameCount
    };

    setTimeout(() => GameSetup.showMatchResults(this.state.currentMatch, results), 500);

    // Hide match display
    const matchDisplay = document.querySelector('.match-score-display');
    if (matchDisplay) matchDisplay.style.display = 'none';
  },

  // Get current match state
  getMatchState() {
    return { ...this.state };
  },

  // Check if in match mode
  isActive() {
    return this.state.isMatchMode;
  }
};
