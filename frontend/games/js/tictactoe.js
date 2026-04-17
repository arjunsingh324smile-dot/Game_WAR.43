/* =========================================================
   TIC TAC TOE — Full Game Engine with History + Fullscreen HUD
   by UPENDRA LABS
   ========================================================= */

(function() {
  'use strict';

  // Initialize sound manager
  SoundManager.init();
  SoundManager.autoStartBgMusic();

  const board = document.getElementById('board');
  const statusText = document.getElementById('statusText');
  const winOverlay = document.getElementById('winOverlay');
  const winText = document.getElementById('winText');
  const winSubtext = document.getElementById('winSubtext');
  const boardContainer = document.getElementById('boardContainer');
  const gameModeSelect = document.getElementById('gameMode');
  const boardThemeSelect = document.getElementById('boardTheme');
  const onlinePanel = document.getElementById('onlinePanel');
  const difficultyGroup = document.getElementById('difficultyGroup');
  const p1Info = document.getElementById('p1Info');
  const p2Info = document.getElementById('p2Info');
  const p1Name = document.getElementById('p1Name');
  const p2Name = document.getElementById('p2Name');

  let cells = Array(9).fill(null);
  let currentTurn = 'X';
  let gameActive = true;
  let mode = 'demo';
  let difficulty = 'basic';
  let scores = JSON.parse(localStorage.getItem('tttScores') || '{"X":0,"O":0,"D":0}');
  let gameHistory = JSON.parse(localStorage.getItem('tttHistory') || '[]');
  let onlineState = null;
  let muted = SoundManager.isMuted();

  const token = AuthHelper.getToken();
  let socket;
  try { socket = io({ auth: { token } }); } catch(e) { socket = null; }

  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const ALL_THEMES = ['classic','wooden','neon','ocean','royal','midnight','emerald'];

  // Minimax AI
  function minimax(b, isMax, depth, maxDepth) {
    const winner = checkWinner(b);
    if (winner === 'O') return 10 - depth;
    if (winner === 'X') return depth - 10;
    if (b.every(c => c !== null)) return 0;
    if (depth >= maxDepth) return 0;
    if (isMax) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) { if (b[i] === null) { b[i] = 'O'; best = Math.max(best, minimax(b, false, depth+1, maxDepth)); b[i] = null; } }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) { if (b[i] === null) { b[i] = 'X'; best = Math.min(best, minimax(b, true, depth+1, maxDepth)); b[i] = null; } }
      return best;
    }
  }

  function normalizeDifficulty(level) {
    if (level === 'easy') return 'basic';
    if (level === 'impossible') return 'hard';
    return ['basic', 'friendly', 'medium', 'hard'].includes(level) ? level : 'medium';
  }

  function getAIMove(b) {
    const empty = b.map((c,i) => c === null ? i : null).filter(v => v !== null);
    if (empty.length === 0) return -1;

    const profile = {
      basic: { optimalChance: 0.0, maxDepth: 1 },
      friendly: { optimalChance: 0.25, maxDepth: 4 },
      medium: { optimalChance: 0.65, maxDepth: 7 },
      hard: { optimalChance: 1.0, maxDepth: 9 }
    }[normalizeDifficulty(difficulty)];

    if (Math.random() > profile.optimalChance) {
      return empty[Math.floor(Math.random() * empty.length)];
    }

    let bestScore = -Infinity, bestMove = empty[0];
    for (const i of empty) { b[i] = 'O'; const score = minimax(b, false, 0, profile.maxDepth); b[i] = null; if (score > bestScore) { bestScore = score; bestMove = i; } }
    return bestMove;
  }

  function checkWinner(b) { for (const [a, bc, c] of LINES) { if (b[a] && b[a] === b[bc] && b[bc] === b[c]) return b[a]; } return null; }
  function getWinLine(b) { for (const line of LINES) { const [a, bc, c] = line; if (b[a] && b[a] === b[bc] && b[bc] === b[c]) return line; } return null; }

  // Render
  function renderBoard() {
    board.innerHTML = '';
    cells.forEach((cell, i) => {
      const el = document.createElement('button');
      el.className = 'ttt-cell';
      if (cell) { el.textContent = cell; el.classList.add(cell === 'X' ? 'x-mark' : 'o-mark', 'taken'); }
      el.addEventListener('click', () => handleCellClick(i));
      board.appendChild(el);
    });
    const winLine = getWinLine(cells);
    if (winLine) { const cellEls = board.querySelectorAll('.ttt-cell'); winLine.forEach(i => cellEls[i].classList.add('win-cell')); }
    updatePlayerHighlight();
    updateFullscreenHUD();
  }

  function updatePlayerHighlight() {
    p1Info.classList.toggle('active', currentTurn === 'X' && gameActive);
    p2Info.classList.toggle('active', currentTurn === 'O' && gameActive);
  }

  function updateFullscreenHUD() {
    const fsP1 = document.getElementById('fsP1');
    const fsP2 = document.getElementById('fsP2');
    const fsTurn = document.getElementById('fsTurn');
    if (fsP1) fsP1.textContent = p1Name.textContent;
    if (fsP2) fsP2.textContent = p2Name.textContent;
    if (fsTurn) {
      if (!gameActive) fsTurn.textContent = 'Game Over';
      else fsTurn.textContent = currentTurn === 'X' ? `${p1Name.textContent}'s turn` : `${p2Name.textContent}'s turn`;
      fsTurn.className = 'fs-turn' + (gameActive ? ' fs-turn-active' : '');
    }
  }

  function updateScoreDisplay() {
    document.getElementById('scoreX').textContent = scores.X;
    document.getElementById('scoreO').textContent = scores.O;
    document.getElementById('scoreDraw').textContent = scores.D;
  }

  function showWin(winner) {
    if (winner) {
      const name = winner === 'X' ? p1Name.textContent : p2Name.textContent;
      winText.textContent = `🎉 ${winner} Wins!`;
      winSubtext.textContent = `${name} wins the game!`;
      scores[winner]++;
      // Play win sounds
      SoundManager.play('winninggame');
      SoundManager.notifyWinningGame(name, 'wins Tic Tac Toe! 🏆');
      
      // Play winnigmatch.wav with controlled volume
      const winAudio = new Audio('/assets/winnigmatch.wav');
      winAudio.volume = Math.min(SoundManager.getVolume() * 0.6, 1);
      winAudio.play().catch(() => {});
      
      showConfetti(40);
      addHistory(name, 'win', winner);
      
          // Update match if in match mode
          if (typeof MatchManager !== 'undefined' && MatchManager.isActive()) {
            MatchManager.recordGameResult(winner === 'X' ? 'player1' : 'player2');
          }
    } else {
      winText.textContent = '🤝 Draw!';
      winSubtext.textContent = 'No one wins this round';
      scores.D++;
      SoundManager.play('draw');
      addHistory('Nobody', 'draw', '-');
    }
    localStorage.setItem('tttScores', JSON.stringify(scores));
    updateScoreDisplay();
    setTimeout(() => winOverlay.classList.add('active'), 500);
  }

  // History
  function addHistory(winner, result, symbol) {
    gameHistory.unshift({ winner, result, symbol, mode, date: new Date().toLocaleString() });
    if (gameHistory.length > 20) gameHistory.pop();
    localStorage.setItem('tttHistory', JSON.stringify(gameHistory));
    renderHistory();
  }

  function renderHistory() {
    const panel = document.getElementById('historyPanel');
    if (!panel) return;
    if (gameHistory.length === 0) { panel.innerHTML = '<p class="text-muted text-xs">No games yet</p>'; return; }
    panel.innerHTML = gameHistory.slice(0, 10).map(h => `
      <div class="history-entry">
        <span class="history-result ${h.result}">${h.result === 'win' ? '🏆' : '🤝'} ${h.winner}</span>
        <span class="history-date">${h.date}</span>
      </div>
    `).join('');
  }

  window.clearHistory = function() {
    gameHistory = [];
    localStorage.removeItem('tttHistory');
    renderHistory();
    Toast.info('History cleared');
  };

  // Click Handler
  function handleCellClick(index) {
    if (!gameActive || cells[index] !== null) return;
    if (mode === 'online') {
      if (!onlineState?.roomCode) return;
      socket.emit('ttt:move', { roomCode: onlineState.roomCode, index }, (res) => { if (!res.ok) Toast.error(res.message); else SoundManager.play('move'); });
      return;
    }
    cells[index] = currentTurn;
    SoundManager.play('move');
    const winner = checkWinner(cells);
    if (winner) { gameActive = false; statusText.textContent = `${winner} wins!`; renderBoard(); showWin(winner); return; }
    if (cells.every(c => c !== null)) { gameActive = false; statusText.textContent = "It's a draw!"; renderBoard(); showWin(null); return; }
    currentTurn = currentTurn === 'X' ? 'O' : 'X';
    statusText.textContent = `${currentTurn}'s turn`;
    renderBoard();

    if (mode === 'ai' && currentTurn === 'O' && gameActive) {
      statusText.textContent = 'AI is thinking...';
      const normalizedDifficulty = normalizeDifficulty(difficulty);
      const delay = normalizedDifficulty === 'hard' ? 300 : normalizedDifficulty === 'medium' ? 420 : normalizedDifficulty === 'friendly' ? 560 : 700;
      setTimeout(() => {
        if (!gameActive) return;
        const aiIdx = getAIMove([...cells]);
        if (aiIdx === -1) return;
        cells[aiIdx] = 'O';
        SoundManager.play('move');
        const aiWinner = checkWinner(cells);
        if (aiWinner) { gameActive = false; statusText.textContent = 'AI wins!'; renderBoard(); showWin(aiWinner); return; }
        if (cells.every(c => c !== null)) { gameActive = false; statusText.textContent = "It's a draw!"; renderBoard(); showWin(null); return; }
        currentTurn = 'X';
        statusText.textContent = "Your turn (X)";
        renderBoard();
      }, delay);
    }
  }

  function resetGame() {
    cells = Array(9).fill(null);
    currentTurn = 'X';
    gameActive = true;
    onlineState = null;
    winOverlay.classList.remove('active');
    SoundManager.play('newgame');
    updateModeUI();
    renderBoard();
    statusText.textContent = `${mode === 'ai' ? 'Your turn (X)' : "X's turn"}`;
  }

  function updateModeUI() {
    const isAI = mode === 'ai';
    const isOnline = mode === 'online';
    difficultyGroup.style.display = isAI ? 'flex' : 'none';
    onlinePanel.classList.toggle('hidden', !isOnline);
    if (isAI) { p1Name.textContent = 'You'; p2Name.textContent = `AI (${difficulty})`; }
    else if (isOnline) { p1Name.textContent = AuthHelper.getUser()?.username || 'You'; p2Name.textContent = 'Waiting...'; }
    else { p1Name.textContent = 'Player 1'; p2Name.textContent = 'Player 2'; }
  }

  // Events
  if (gameModeSelect) {
    gameModeSelect.addEventListener('change', () => { mode = gameModeSelect.value; resetGame(); });
  }

  document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      difficulty = normalizeDifficulty(btn.dataset.diff);
      p2Name.textContent = `AI (${difficulty})`;
      resetGame();
    });
  });

  boardThemeSelect.addEventListener('change', () => {
    const theme = boardThemeSelect.value;
    ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
    boardContainer.classList.add(`board-${theme}`);
    localStorage.setItem('ghBoardTheme', theme);
  });

  document.getElementById('soundBtn').addEventListener('click', () => {
    muted = !muted;
    SoundManager.setMuted(muted);
    document.getElementById('soundBtn').textContent = muted ? '🔇' : '🔊';
  });

  document.getElementById('fullscreenBtn').addEventListener('click', () => FullScreenHelper.toggle(boardContainer));
  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('playAgainBtn').addEventListener('click', resetGame);

  // Online
  document.getElementById('createBtn')?.addEventListener('click', () => {
    if (mode !== 'online') return;
    const entryFee = Number(document.getElementById('entryFee').value || 0);
    socket.emit('ttt:createRoom', { entryFee }, (res) => { if (!res.ok) { Toast.error(res.message); return; } applyOnlineState(res.state); Toast.success('Room created!'); });
  });
  document.getElementById('joinBtn')?.addEventListener('click', () => {
    const roomCode = document.getElementById('roomCode').value.trim().toUpperCase();
    if (!roomCode) { Toast.error('Enter room code'); return; }
    socket.emit('ttt:joinRoom', { roomCode }, (res) => { if (!res.ok) { Toast.error(res.message); return; } applyOnlineState(res.state); Toast.success('Joined!'); });
  });
  document.getElementById('joinInviteBtn')?.addEventListener('click', () => {
    const inviteToken = document.getElementById('inviteToken').value.trim();
    if (!inviteToken) { Toast.error('Enter invite token'); return; }
    socket.emit('ttt:joinRoom', { inviteToken }, (res) => { if (!res.ok) { Toast.error(res.message); return; } applyOnlineState(res.state); });
  });

  if (socket) { socket.on('ttt:state', (state) => { if (mode === 'online') applyOnlineState(state); }); }

  function applyOnlineState(state) {
    onlineState = state; cells = state.board; currentTurn = state.turn;
    gameActive = state.status === 'active' || state.status === 'waiting';
    if (state.players[0]) p1Name.textContent = state.players[0].username || 'Player 1';
    if (state.players[1]) p2Name.textContent = state.players[1].username || 'Waiting...';
    document.getElementById('roomCode').value = state.roomCode || '';
    if (state.inviteToken) { const box = document.getElementById('inviteBox'); box.textContent = state.inviteLink || state.inviteToken; box.classList.remove('hidden'); }
    if (state.status === 'finished') { gameActive = false; showWin(state.winnerSymbol || null); }
    statusText.textContent = state.status === 'waiting' ? 'Waiting for opponent...' : state.status === 'finished' ? (state.winnerSymbol ? `${state.winnerSymbol} wins!` : 'Draw!') : `${state.turn}'s turn`;
    renderBoard();
  }

  // URL params
  const params = new URLSearchParams(window.location.search);
  const inviteFromUrl = params.get('invite');
  const roomFromUrl = params.get('room');
  if (inviteFromUrl) { if (gameModeSelect) gameModeSelect.value = 'online'; mode = 'online'; updateModeUI(); document.getElementById('inviteToken').value = inviteFromUrl; }
  else if (roomFromUrl) { if (gameModeSelect) gameModeSelect.value = 'online'; mode = 'online'; updateModeUI(); document.getElementById('roomCode').value = roomFromUrl; }

  GameSetup.attachGameStatusBar('.game-main');
  GameSetup.hideSetupControls(['#gameMode', '#difficultyGroup']);

  // Init
  const savedTheme = localStorage.getItem('ghBoardTheme') || 'classic';
  boardThemeSelect.value = savedTheme;
  ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
  boardContainer.classList.add(`board-${savedTheme}`);

  updateScoreDisplay();
  updateModeUI();
  renderBoard();
  renderHistory();
  statusText.textContent = "X's turn — select a cell to play!";

  // Show welcome screen
  const welcomeOverlay = GameSetup.createWelcomeScreen('Tic Tac Toe', '❌⭕', ['local', 'computer', 'match', 'online'], {
    local: (cfg = {}) => {
      mode = 'demo';
      if (gameModeSelect) gameModeSelect.value = 'demo';
      updateModeUI();
      resetGame();
      GameSetup.applySetupStatus({ mode: 'local', players: cfg.players || 2 });
    },
    computer: (cfg = {}) => {
      mode = 'ai';
      if (gameModeSelect) gameModeSelect.value = 'ai';
      difficulty = normalizeDifficulty(cfg.difficulty || 'medium');
      updateModeUI();
      resetGame();
      GameSetup.applySetupStatus({ mode: 'computer', difficulty });
    },
    match: (cfg = {}) => {
      mode = 'ai';
      difficulty = normalizeDifficulty(cfg.difficulty || 'medium');
      if (gameModeSelect) gameModeSelect.value = 'ai';
      if (typeof MatchManager !== 'undefined') {
        MatchManager.startMatch('Tic Tac Toe', {
          count: cfg.count || 3,
          player1Name: 'Player 1 (X)',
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
      if (gameModeSelect) gameModeSelect.value = 'online';
      updateModeUI();
      resetGame();
      GameSetup.applySetupStatus({ mode: 'online' });
    }
  });

  // Add music selector
  GameSetup.showMusicSelector('.game-sidebar');

})();
