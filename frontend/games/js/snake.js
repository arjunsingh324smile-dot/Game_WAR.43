/* =========================================================
   SNAKE & LADDER — Full Canvas Game with FS HUD + History
   by UPENDRA LABS
   ========================================================= */

(function() {
  'use strict';

  // Initialize sound manager
  SoundManager.init();
  SoundManager.autoStartBgMusic();

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const BOARD_SIZE = 10;
  const ALL_THEMES = ['classic','wooden','neon','ocean','royal','midnight','emerald'];

  let CELL = 50;
  function resizeCanvas() {
    const container = canvas.parentElement;
    const maxW = Math.min(container.clientWidth, 500);
    CELL = Math.floor(maxW / BOARD_SIZE);
    canvas.width = CELL * BOARD_SIZE;
    canvas.height = CELL * BOARD_SIZE;
    drawBoard();
  }
  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('fullscreenchange', () => {
    setTimeout(() => {
      resizeCanvas();
      updateFsHUD();
    }, 50);
  });

  const SNAKES = { 16:6, 47:26, 49:11, 56:53, 62:19, 64:60, 87:24, 93:73, 95:75, 98:78 };
  const LADDERS = { 1:38, 4:14, 9:31, 21:42, 28:84, 36:44, 51:67, 71:91, 80:100 };

  const statusText = document.getElementById('statusText');
  const diceBtn = document.getElementById('diceBtn');
  const diceValue = document.getElementById('diceValue');
  const winOverlay = document.getElementById('winOverlay');
  const winText = document.getElementById('winText');
  const winSubtext = document.getElementById('winSubtext');
  const boardContainer = document.getElementById('boardContainer');
  const gameModeSelect = document.getElementById('gameMode');
  const boardThemeSelect = document.getElementById('boardTheme');
  const difficultyGroup = document.getElementById('difficultyGroup');
  const onlinePanel = document.getElementById('onlinePanel');

  let positions = [0, 0];
  let turn = 0;
  let gameActive = true;
  let mode = 'demo';
  let difficulty = 'basic';
  let rolling = false;
  let animating = false;
    let playerCount = 2; // 2 or 4 players
  let gameHistory = JSON.parse(localStorage.getItem('snakeHistory') || '[]');

  const token = AuthHelper.getToken();
  let socket;
  try { socket = io({ auth: { token } }); } catch(e) { socket = null; }

  function normalizeDifficulty(level) {
    if (level === 'easy') return 'basic';
    if (level === 'impossible') return 'hard';
    return ['basic', 'friendly', 'medium', 'hard'].includes(level) ? level : 'medium';
  }

  function posToCoords(pos) {
    if (pos <= 0) return { x: -20, y: canvas.height + 20 };
    const p = pos - 1;
    let row = Math.floor(p / BOARD_SIZE);
    let col = p % BOARD_SIZE;
    if (row % 2 === 1) col = BOARD_SIZE - 1 - col;
    return { x: col * CELL + CELL / 2, y: (BOARD_SIZE - 1 - row) * CELL + CELL / 2 };
  }

  function drawBoard() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let num = 1; num <= 100; num++) {
      const row = Math.floor((num - 1) / BOARD_SIZE);
      let col = (num - 1) % BOARD_SIZE;
      if (row % 2 === 1) col = BOARD_SIZE - 1 - col;
      const x = col * CELL, y = (BOARD_SIZE - 1 - row) * CELL;

      ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.06)';
      ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.strokeRect(x, y, CELL, CELL);

      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(num, x + CELL / 2, y + 12);

      if (SNAKES[num]) { ctx.fillStyle = 'rgba(239,68,68,0.15)'; ctx.fillRect(x, y, CELL, CELL); }
      if (LADDERS[num]) { ctx.fillStyle = 'rgba(16,185,129,0.15)'; ctx.fillRect(x, y, CELL, CELL); }
    }

    // Draw Snakes
    ctx.lineWidth = 3;
    for (const [head, tail] of Object.entries(SNAKES)) {
      const h = posToCoords(parseInt(head)), t = posToCoords(parseInt(tail));
      ctx.strokeStyle = 'rgba(239,68,68,0.6)';
      ctx.beginPath();
      const mx = (h.x + t.x) / 2 + (Math.random() > 0.5 ? 15 : -15);
      ctx.moveTo(h.x, h.y);
      ctx.quadraticCurveTo(mx, (h.y + t.y) / 2, t.x, t.y);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, Math.PI * 2); ctx.fill();
    }

    // Draw Ladders
    for (const [bottom, top] of Object.entries(LADDERS)) {
      const b = posToCoords(parseInt(bottom)), t = posToCoords(parseInt(top));
      ctx.strokeStyle = 'rgba(16,185,129,0.6)';
      ctx.lineWidth = 2;
      const dx = 6;
      ctx.beginPath();
      ctx.moveTo(b.x - dx, b.y); ctx.lineTo(t.x - dx, t.y);
      ctx.moveTo(b.x + dx, b.y); ctx.lineTo(t.x + dx, t.y);
      ctx.stroke();
      for (let i = 1; i < 4; i++) {
        const ratio = i / 4;
        const rx = b.x + (t.x - b.x) * ratio, ry = b.y + (t.y - b.y) * ratio;
        ctx.beginPath(); ctx.moveTo(rx - dx, ry); ctx.lineTo(rx + dx, ry); ctx.stroke();
      }
    }

    // Tokens
    const colors = ['#6366f1', '#ef4444'];
    const names = ['P1', 'P2'];
      const colors4 = ['#6366f1', '#ef4444', '#f59e0b', '#10b981'];
      const names4 = ['P1', 'P2', 'P3', 'P4'];
      const activeColors = playerCount === 4 ? colors4 : colors;
      const activeNames = playerCount === 4 ? names4 : names;
    
      for (let i = 0; i < playerCount; i++) {
        const pos = positions[i];
      if (pos <= 0) return;
        if (pos <= 0) continue;
      const c = posToCoords(pos);
        const c = posToCoords(pos);
      const offset = i === 0 ? -8 : 8;
        const offset = playerCount === 4 ? (i % 2 === 0 ? -8 : 8) : (i === 0 ? -8 : 8);
      ctx.shadowColor = colors[i]; ctx.shadowBlur = 10;
        ctx.shadowColor = activeColors[i]; ctx.shadowBlur = 10;
      ctx.fillStyle = colors[i];
        ctx.fillStyle = activeColors[i];
      ctx.beginPath(); ctx.arc(c.x + offset, c.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'white'; ctx.font = 'bold 9px Inter'; ctx.textAlign = 'center';
      ctx.fillText(names[i], c.x + offset, c.y + 3);
      ctx.fillText(activeNames[i], c.x + offset, c.y + 3);
    }
    ctx.shadowBlur = 0;
  }

  function applyRules(pos) {
    if (SNAKES[pos]) { SoundManager.play('snake'); statusText.textContent += ` 🐍 Snake! Down to ${SNAKES[pos]}`; return SNAKES[pos]; }
    if (LADDERS[pos]) { SoundManager.play('ladder'); statusText.textContent += ` 🪜 Ladder! Up to ${LADDERS[pos]}`; return LADDERS[pos]; }
    return pos;
  }

  function animateMove(playerIdx, from, to, callback) {
    if (from >= to) { callback(); return; }
    animating = true;
    let current = from;
    const interval = setInterval(() => {
      current++;
      positions[playerIdx] = current;
      drawBoard();
      if (current >= to) {
        clearInterval(interval);
        const finalPos = applyRules(to);
        if (finalPos !== to) {
          setTimeout(() => { positions[playerIdx] = finalPos; drawBoard(); animating = false; callback(); }, 300);
        } else { animating = false; callback(); }
      }
    }, 100);
  }

  function rollDice() { return 1 + Math.floor(Math.random() * 6); }

  function processRoll(dice) {
    const playerIdx = turn;
    const playerName = playerIdx === 0 ? document.getElementById('p1Name').textContent : document.getElementById('p2Name').textContent;
    const newPos = positions[playerIdx] + dice;
    statusText.textContent = `${playerName} rolled ${dice}`;
    diceValue.textContent = dice;
    updateFsHUD(dice);

    if (newPos > 100) { statusText.textContent += ' — need exact roll!'; nextTurn(); return; }
    if (newPos === 100) {
      animateMove(playerIdx, positions[playerIdx], 100, () => {
        gameActive = false;
        winText.textContent = `🎉 ${playerName} Wins!`;
        winSubtext.textContent = 'Reached position 100!';
        SoundManager.play('winninggame');
        SoundManager.notifyWinningGame(playerName, 'wins Snake & Ladder! 🏆');
        
                // Play winnigmatch.wav with controlled volume
                const winAudio = new Audio('/assets/winnigmatch.wav');
                winAudio.volume = Math.min(SoundManager.getVolume() * 0.6, 1);
                winAudio.play().catch(() => {});
        
                // Update match if in match mode
                if (typeof MatchManager !== 'undefined' && MatchManager.isActive()) {
                  MatchManager.recordGameResult(playerIdx === 0 ? 'player1' : 'player2');
                }
        
        showConfetti(50);
        setTimeout(() => winOverlay.classList.add('active'), 500);
        addHistory(playerName);
      });
      return;
    }
    animateMove(playerIdx, positions[playerIdx], newPos, () => { updatePositionDisplay(); nextTurn(); });
  }

  function nextTurn() {
    turn = (turn + 1) % playerCount;
    updatePlayerHighlight();
    const nameEls = [
      document.getElementById('p1Name'),
      document.getElementById('p2Name'),
      document.getElementById('p3Name'),
      document.getElementById('p4Name')
    ];
    const name = nameEls[turn]?.textContent || `Player ${turn + 1}`;
    updateFsHUD();

    if (mode === 'ai' && turn === 1 && gameActive) {
      const delays = { basic: 1700, friendly: 1250, medium: 900, hard: 500 };
      statusText.textContent = 'AI is rolling...';
      setTimeout(() => {
        if (!gameActive) return;
        const dice = rollDice();
        diceBtn.classList.add('rolling');
        setTimeout(() => { diceBtn.classList.remove('rolling'); processRoll(dice); }, 500);
      }, delays[normalizeDifficulty(difficulty)] || delays.medium);
    } else {
      statusText.textContent = `${name}'s turn — roll the dice!`;
    }
  }

  function updatePositionDisplay() {
    document.getElementById('p1Pos').textContent = `Pos: ${positions[0]}`;
    document.getElementById('p2Pos').textContent = `Pos: ${positions[1]}`;
    if (playerCount === 4) {
      document.getElementById('p3Pos').textContent = `Pos: ${positions[2]}`;
      document.getElementById('p4Pos').textContent = `Pos: ${positions[3]}`;
    }
  }

  function updatePlayerHighlight() {
    document.getElementById('p1Info').classList.toggle('active', turn === 0 && gameActive);
    document.getElementById('p2Info').classList.toggle('active', turn === 1 && gameActive);
    document.getElementById('p3Info').classList.toggle('active', playerCount === 4 && turn === 2 && gameActive);
    document.getElementById('p4Info').classList.toggle('active', playerCount === 4 && turn === 3 && gameActive);
  }

  function updateFsHUD(dice) {
    const fsP1 = document.getElementById('fsP1');
    const fsP2 = document.getElementById('fsP2');
    const fsTurn = document.getElementById('fsTurn');
    const fsDiceVal = document.getElementById('fsDiceVal');

    if (fsP1) fsP1.textContent = document.getElementById('p1Name').textContent;
    if (fsP2) fsP2.textContent = document.getElementById('p2Name').textContent;
    if (fsTurn) {
      const nameEls = [
        document.getElementById('p1Name'),
        document.getElementById('p2Name'),
        document.getElementById('p3Name'),
        document.getElementById('p4Name')
      ];
      const name = nameEls[turn]?.textContent || `Player ${turn + 1}`;
      fsTurn.textContent = gameActive ? `${name}'s turn` : 'Game Over';
    }
    if (fsDiceVal && dice) fsDiceVal.textContent = dice;
  }

  // History
  function addHistory(winner) {
    gameHistory.unshift({ winner, date: new Date().toLocaleString(), mode });
    if (gameHistory.length > 20) gameHistory.pop();
    localStorage.setItem('snakeHistory', JSON.stringify(gameHistory));
    renderHistory();
  }

  function renderHistory() {
    const panel = document.getElementById('historyPanel');
    if (!panel) return;
    if (gameHistory.length === 0) { panel.innerHTML = '<p class="text-muted text-xs">No games yet</p>'; return; }
    panel.innerHTML = gameHistory.slice(0, 10).map(h => `
      <div class="history-entry">
        <span class="history-result win">🏆 ${h.winner}</span>
        <span class="history-date">${h.date}</span>
      </div>
    `).join('');
  }

  // Dice Click
  diceBtn.addEventListener('click', () => {
    if (!gameActive || rolling || animating) return;
    if (mode === 'ai' && turn === 1) return;
    SoundManager.play('dice');
    rolling = true;
    diceBtn.classList.add('rolling');
    setTimeout(() => { diceBtn.classList.remove('rolling'); rolling = false; processRoll(rollDice()); }, 500);
  });

  // Fullscreen HUD dice quick-roll support
  document.getElementById('fsDice')?.addEventListener('click', () => {
    if (!document.fullscreenElement) return;
    diceBtn.click();
  });

  function resetGame() {
    positions = playerCount === 4 ? [0, 0, 0, 0] : [0, 0];
    turn = 0;
    gameActive = true;
    rolling = false;
    animating = false;
    diceValue.textContent = '-'; winOverlay.classList.remove('active');
    SoundManager.play('newgame');
    updateModeUI(); updatePositionDisplay(); updatePlayerHighlight(); drawBoard(); updateFsHUD();
    statusText.textContent = 'Roll the dice to start!';
  }

  function updateModeUI() {
    const isAI = mode === 'ai', isOnline = mode === 'online';
    const isLocal4 = mode === 'local4';
    playerCount = isLocal4 ? 4 : 2;

    difficultyGroup.style.display = isAI ? 'flex' : 'none';
    onlinePanel.classList.toggle('hidden', !isOnline);

    // Toggle extra players for local 4-player mode
    document.getElementById('p3Info').style.display = isLocal4 ? 'flex' : 'none';
    document.getElementById('p4Info').style.display = isLocal4 ? 'flex' : 'none';

    document.getElementById('p1Name').textContent = isAI ? 'You' : 'Player 1';
    document.getElementById('p2Name').textContent = isAI ? `AI (${difficulty})` : 'Player 2';
    document.getElementById('p3Name').textContent = 'Player 3';
    document.getElementById('p4Name').textContent = 'Player 4';
  }

  // Events
  gameModeSelect.addEventListener('change', () => {
    mode = gameModeSelect.value;
    updateModeUI();
    resetGame();
  });
  document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); difficulty = normalizeDifficulty(btn.dataset.diff); resetGame();
    });
  });

  boardThemeSelect.addEventListener('change', () => {
    const theme = boardThemeSelect.value;
    ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
    boardContainer.classList.add(`board-${theme}`);
    localStorage.setItem('ghBoardTheme', theme);
  });

  document.getElementById('soundBtn').addEventListener('click', () => {
    const m = !SoundManager.isMuted();
    SoundManager.setMuted(m);
    document.getElementById('soundBtn').textContent = m ? '🔇' : '🔊';
  });

  document.getElementById('fullscreenBtn').addEventListener('click', () => FullScreenHelper.toggle(boardContainer));
  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('playAgainBtn').addEventListener('click', resetGame);
  document.getElementById('clearHistBtn')?.addEventListener('click', () => {
    gameHistory = []; localStorage.removeItem('snakeHistory'); renderHistory(); Toast.info('History cleared');
  });

  // Snake/Ladder Lists
  document.getElementById('snakeList').innerHTML = Object.entries(SNAKES).map(([h,t]) => `<li>🐍 ${h} → ${t}</li>`).join('');
  document.getElementById('ladderList').innerHTML = Object.entries(LADDERS).map(([b,t]) => `<li>🪜 ${b} → ${t}</li>`).join('');

  // Online
  document.getElementById('createBtn')?.addEventListener('click', () => {
    if (!socket) { Toast.error('Socket not available'); return; }
    socket.emit('snake:createRoom', { entryFee: Number(document.getElementById('entryFee').value || 0) }, res => {
      if (res?.ok) Toast.success('Room created!'); else Toast.error(res?.message || 'Failed');
    });
  });
  document.getElementById('joinBtn')?.addEventListener('click', () => {
    if (!socket) return;
    socket.emit('snake:joinRoom', { roomCode: document.getElementById('roomCode').value.trim().toUpperCase() }, res => {
      if (res?.ok) Toast.success('Joined!'); else Toast.error(res?.message || 'Failed');
    });
  });

  // Init
  const savedTheme = localStorage.getItem('ghBoardTheme') || 'classic';
  boardThemeSelect.value = savedTheme;
  ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
  boardContainer.classList.add(`board-${savedTheme}`);

  resizeCanvas();
  updatePlayerHighlight(); renderHistory(); updateFsHUD();
  statusText.textContent = 'Roll the dice to start!';

  GameSetup.attachGameStatusBar('.game-main');
  GameSetup.hideSetupControls(['#gameMode', '#difficultyGroup']);

  // Show welcome screen
  const welcomeOverlay = GameSetup.createWelcomeScreen('Snake & Ladder', '🐍', ['local', 'computer', 'match', 'online'], {
    local: (cfg = {}) => {
      mode = (cfg.players || 2) >= 4 ? 'local4' : 'local';
      gameModeSelect.value = mode;
      updateModeUI();
      resetGame();
      GameSetup.applySetupStatus({ mode: 'local', players: mode === 'local4' ? 4 : 2 });
    },
    computer: (cfg = {}) => {
      mode = 'ai';
      gameModeSelect.value = 'ai';
      difficulty = normalizeDifficulty(cfg.difficulty || 'medium');
      updateModeUI();
      resetGame();
      GameSetup.applySetupStatus({ mode: 'computer', difficulty });
    },
    match: (cfg = {}) => {
      mode = 'ai';
      difficulty = normalizeDifficulty(cfg.difficulty || 'medium');
      gameModeSelect.value = mode;
      if (typeof MatchManager !== 'undefined') {
        MatchManager.startMatch('Snake & Ladder', {
          count: cfg.count || 3,
          player1Name: 'Player 1',
          player2Name: `AI (${difficulty})`
        });
      }
      updateModeUI();
      resetGame();
      GameSetup.applySetupStatus({ mode: 'match', difficulty, count: cfg.count || 3 });
      Toast.info(`🏆 Match Mode: ${cfg.count || 3} games`);
    },
    online: () => {
      mode = 'online';
      gameModeSelect.value = 'online';
      updateModeUI();
      resetGame();
      GameSetup.applySetupStatus({ mode: 'online' });
    }
  });

  // Add music selector
  GameSetup.showMusicSelector('.game-sidebar');

})();
