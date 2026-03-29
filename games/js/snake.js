/* =========================================================
   SNAKE & LADDER — Full Canvas Game with FS HUD + History
   by UPENDRA LABS
   ========================================================= */

(function() {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const CELL = 50;
  const BOARD_SIZE = 10;
  const ALL_THEMES = ['classic','wooden','neon','ocean','royal','midnight','emerald'];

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
  let difficulty = 'easy';
  let rolling = false;
  let animating = false;
  let gameHistory = JSON.parse(localStorage.getItem('snakeHistory') || '[]');

  const token = AuthHelper.getToken();
  let socket;
  try { socket = io({ auth: { token } }); } catch(e) { socket = null; }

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
    ctx.fillRect(0, 0, 500, 500);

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
    positions.forEach((pos, i) => {
      if (pos <= 0) return;
      const c = posToCoords(pos);
      const offset = i === 0 ? -8 : 8;
      ctx.shadowColor = colors[i]; ctx.shadowBlur = 10;
      ctx.fillStyle = colors[i];
      ctx.beginPath(); ctx.arc(c.x + offset, c.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'white'; ctx.font = 'bold 9px Inter'; ctx.textAlign = 'center';
      ctx.fillText(names[i], c.x + offset, c.y + 3);
    });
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
        SoundManager.play('win');
        showConfetti(50);
        setTimeout(() => winOverlay.classList.add('active'), 500);
        addHistory(playerName);
      });
      return;
    }
    animateMove(playerIdx, positions[playerIdx], newPos, () => { updatePositionDisplay(); nextTurn(); });
  }

  function nextTurn() {
    turn = 1 - turn;
    updatePlayerHighlight();
    const name = turn === 0 ? document.getElementById('p1Name').textContent : document.getElementById('p2Name').textContent;
    updateFsHUD();

    if (mode === 'ai' && turn === 1 && gameActive) {
      const delays = { easy: 1500, medium: 1000, hard: 500 };
      statusText.textContent = 'AI is rolling...';
      setTimeout(() => {
        if (!gameActive) return;
        const dice = rollDice();
        diceBtn.classList.add('rolling');
        setTimeout(() => { diceBtn.classList.remove('rolling'); processRoll(dice); }, 500);
      }, delays[difficulty]);
    } else {
      statusText.textContent = `${name}'s turn — roll the dice!`;
    }
  }

  function updatePositionDisplay() {
    document.getElementById('p1Pos').textContent = `Pos: ${positions[0]}`;
    document.getElementById('p2Pos').textContent = `Pos: ${positions[1]}`;
  }

  function updatePlayerHighlight() {
    document.getElementById('p1Info').classList.toggle('active', turn === 0 && gameActive);
    document.getElementById('p2Info').classList.toggle('active', turn === 1 && gameActive);
  }

  function updateFsHUD(dice) {
    const fsP1 = document.getElementById('fsP1');
    const fsP2 = document.getElementById('fsP2');
    const fsTurn = document.getElementById('fsTurn');
    const fsDiceVal = document.getElementById('fsDiceVal');

    if (fsP1) fsP1.textContent = document.getElementById('p1Name').textContent;
    if (fsP2) fsP2.textContent = document.getElementById('p2Name').textContent;
    if (fsTurn) {
      const name = turn === 0 ? document.getElementById('p1Name').textContent : document.getElementById('p2Name').textContent;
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

  function resetGame() {
    positions = [0, 0]; turn = 0; gameActive = true; rolling = false; animating = false;
    diceValue.textContent = '-'; winOverlay.classList.remove('active');
    SoundManager.play('newgame');
    updateModeUI(); updatePositionDisplay(); updatePlayerHighlight(); drawBoard(); updateFsHUD();
    statusText.textContent = 'Roll the dice to start!';
  }

  function updateModeUI() {
    const isAI = mode === 'ai', isOnline = mode === 'online';
    difficultyGroup.style.display = isAI ? 'flex' : 'none';
    onlinePanel.classList.toggle('hidden', !isOnline);
    document.getElementById('p1Name').textContent = isAI ? 'You' : 'Player 1';
    document.getElementById('p2Name').textContent = isAI ? `AI (${difficulty})` : 'Player 2';
  }

  // Events
  gameModeSelect.addEventListener('change', () => { mode = gameModeSelect.value; resetGame(); });
  document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); difficulty = btn.dataset.diff; resetGame();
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

  drawBoard(); updatePlayerHighlight(); renderHistory(); updateFsHUD();
  statusText.textContent = 'Roll the dice to start!';

})();
