/* =========================================================
   TIGER & GOAT (Bagh Chal) — Full Game with Setup Gate
   Customizable icons, history, win overlay
   by UPENDRA LABS
   ========================================================= */

// Initialize sound manager
SoundManager.init();
SoundManager.autoStartBgMusic();

const SIZE = 5;
const NODES = SIZE * SIZE;
const EMPTY = 0, TIGER = 1, GOAT = 2;
const DIRECTIONS = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const ALL_THEMES = ['classic','wooden','neon','ocean','royal','midnight','emerald'];

const sideSelect = document.getElementById('side-select');
const opponentSelect = document.getElementById('opponent-select');
const difficultySelect = document.getElementById('difficulty-select');
const startButton = document.getElementById('start-btn');
const resetButton = document.getElementById('reset-btn');
const statusText = document.getElementById('status-text');
const goatsLeftText = document.getElementById('goats-left-text');
const capturedText = document.getElementById('captured-text');
const linesSvg = document.getElementById('board-lines');
const nodesContainer = document.getElementById('board-nodes');
const boardContainer = document.getElementById('boardContainer');

let tigerEmoji = '🐯';
let goatEmoji = '🐐';
let gameHistory = JSON.parse(localStorage.getItem('tgHistory') || '[]');

const adjacency = buildAdjacency();
const edges = buildEdges(adjacency);

let state = createInitialState();
let selectedNode = null;
let highlightedTargets = new Set();
let aiTimeout = null;
let gameStarted = false;

// Socket
let socket = null, currentRoomCode = null;

init();

function init() {
  bindControls();
  initSocket();
  initGameHubUI();
  renderHistory();
  updateSetupDisplay();

  GameSetup.attachGameStatusBar('.game-main');
  GameSetup.hideSetupControls(['#opponent-select', '#side-select', '#difficulty-select']);

  // Show welcome screen
  if (typeof GameSetup !== 'undefined') {
    const welcomeOverlay = GameSetup.createWelcomeScreen('Tiger & Goat', '🐯🐐', ['local', 'computer', 'match', 'online'], {
      local: (cfg = {}) => {
        opponentSelect.value = 'human';
        sideSelect.value = 'goat';
        gameStarted = true;
        document.getElementById('setup-gate').classList.add('hidden');
        document.getElementById('game-area').classList.remove('hidden');
        startMatch();
        updateSetupDisplay();
        GameSetup.applySetupStatus({ mode: 'local', players: cfg.players || 2 });
      },
      computer: (cfg = {}) => {
        opponentSelect.value = 'computer';
        sideSelect.value = 'goat';
        difficultySelect.value = cfg.difficulty || 'medium';
        gameStarted = true;
        document.getElementById('setup-gate').classList.add('hidden');
        document.getElementById('game-area').classList.remove('hidden');
        startMatch();
        updateSetupDisplay();
        GameSetup.applySetupStatus({ mode: 'computer', difficulty: difficultySelect.value });
      },
      match: (cfg = {}) => {
        opponentSelect.value = 'computer';
        difficultySelect.value = cfg.difficulty || 'medium';
        if (typeof MatchManager !== 'undefined') {
          MatchManager.startMatch('Tiger & Goat', {
            count: cfg.count || 3,
            player1Name: 'Tigers',
            player2Name: `AI (${difficultySelect.value})`
          });
        }
        gameStarted = true;
        document.getElementById('setup-gate').classList.add('hidden');
        document.getElementById('game-area').classList.remove('hidden');
        startMatch();
        updateSetupDisplay();
        GameSetup.applySetupStatus({ mode: 'match', difficulty: difficultySelect.value, count: cfg.count || 3 });
        if (typeof Toast !== 'undefined') Toast.info(`🏆 Match Mode: ${cfg.count || 3} games`);
      },
      online: () => {
        opponentSelect.value = 'online';
        gameStarted = true;
        document.getElementById('setup-gate').classList.add('hidden');
        document.getElementById('game-area').classList.remove('hidden');
        startMatch();
        updateSetupDisplay();
        GameSetup.applySetupStatus({ mode: 'online' });
      }
    });

    // Add music selector
    GameSetup.showMusicSelector('.game-sidebar');
  }
}

function bindControls() {
  startButton.addEventListener('click', () => {
    gameStarted = true;
    document.getElementById('setup-gate').classList.add('hidden');
    document.getElementById('game-area').classList.remove('hidden');
    startMatch();
  });

  resetButton.addEventListener('click', () => {
    clearAiTurn();
    gameStarted = false;
    document.getElementById('setup-gate').classList.remove('hidden');
    document.getElementById('game-area').classList.add('hidden');
    state = createInitialState();
    selectedNode = null;
    highlightedTargets.clear();
    updateSetupDisplay();
  });

  document.getElementById('playAgainBtn')?.addEventListener('click', () => {
    document.getElementById('winOverlay').classList.remove('active');
    startMatch();
  });

  opponentSelect.addEventListener('change', () => {
    difficultySelect.disabled = opponentSelect.value !== 'computer';
    const panel = document.getElementById('onlinePanel');
    if (panel) panel.classList.toggle('hidden', opponentSelect.value !== 'online');
    updateSetupDisplay();
  });

  sideSelect.addEventListener('change', updateSetupDisplay);
  difficultySelect.addEventListener('change', updateSetupDisplay);

  document.getElementById('tiger-style')?.addEventListener('change', e => { tigerEmoji = e.target.value; if (gameStarted) render(); });
  document.getElementById('goat-style')?.addEventListener('change', e => { goatEmoji = e.target.value; if (gameStarted) render(); });
  document.getElementById('clearHistBtn')?.addEventListener('click', () => { gameHistory = []; localStorage.removeItem('tgHistory'); renderHistory(); Toast.info('History cleared'); });

  // Online
  document.getElementById('createBtn')?.addEventListener('click', () => {
    if (!socket) return;
    const fee = document.getElementById('entryFee')?.value || 0;
    socket.emit('tigergoat:createRoom', { entryFee: fee }, res => {
      if (!res.ok) return Toast.error(res.message);
      currentRoomCode = res.state.roomCode;
      document.getElementById('inviteBox').textContent = res.state.inviteLink || res.state.roomCode;
      document.getElementById('inviteBox').classList.remove('hidden');
      Toast.success('Room created!');
    });
  });
  document.getElementById('joinBtn')?.addEventListener('click', () => {
    if (!socket) return;
    const code = document.getElementById('roomCode')?.value;
    if (!code) return;
    socket.emit('tigergoat:joinRoom', { roomCode: code }, res => {
      if (!res.ok) return Toast.error(res.message);
      currentRoomCode = res.state.roomCode;
      Toast.success('Joined!');
    });
  });
}

function updateSetupDisplay() {
  const side = sideSelect.value;
  const opp = opponentSelect.value;
  const goatPlayer = document.getElementById('goat-player');
  const tigerPlayer = document.getElementById('tiger-player');
  if (opp === 'computer') {
    goatPlayer.textContent = side === 'goat' ? 'You' : `AI (${difficultySelect.value})`;
    tigerPlayer.textContent = side === 'tiger' ? 'You' : `AI (${difficultySelect.value})`;
  } else {
    goatPlayer.textContent = 'Player 1 (Goat)';
    tigerPlayer.textContent = 'Player 2 (Tiger)';
  }
}

function initSocket() {
  if (typeof io === 'undefined') return;
  socket = io();

  socket.on('tigergoat:state', serverState => {
    if (serverState.roomCode !== currentRoomCode) return;
    if (serverState.status === 'active' && serverState.customState && serverState.customState.turn) {
      // Sync local state to server custom state
      state.board = serverState.customState.board;
      state.turn = serverState.customState.turn;
      state.goatsPlaced = serverState.customState.goatsPlaced;
      state.goatsCaptured = serverState.customState.goatsCaptured;
      render();
    }
  });

  // Intercept the end of turn if online
  const origEndTurn = endTurnAndCheckWin;
  window.endTurnAndCheckWin = function() {
    origEndTurn();
    if (state.settings.opponent === 'online' && socket && currentRoomCode) {
      socket.emit('tigergoat:move', {
        roomCode: currentRoomCode,
        syncState: {
          board: state.board, turn: state.turn, goatsPlaced: state.goatsPlaced, goatsCaptured: state.goatsCaptured
        }
      }, () => {});
      
      if (state.winner) {
         // I am the winner, or someone won. MVP: Notify backend.
         const isDraw = state.winner === 'draw';
         socket.emit('tigergoat:gameOver', { roomCode: currentRoomCode, isDraw, winnerUserId: AuthHelper.getUser()?.id }, () => {});
      }
    }
  };
}

function initGameHubUI() {
  const fsBtn = document.getElementById('fullscreenBtn');
  if (fsBtn) fsBtn.addEventListener('click', () => FullScreenHelper.toggle(boardContainer || document.getElementById('game-area')));

  const setBtn = document.getElementById('settingsBtn');
  if (setBtn) setBtn.addEventListener('click', () => { if (typeof SettingsModal !== 'undefined') SettingsModal.open(); });

  // Sound toggle
  const soundBtn = document.getElementById('soundBtn');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      const isMuted = SoundManager.isMuted();
      SoundManager.setMuted(!isMuted);
      soundBtn.textContent = isMuted ? '🔊' : '🔇';
      soundBtn.title = isMuted ? 'Sound On' : 'Sound Off';
      Toast.show(isMuted ? '🔊 Sound On' : '🔇 Sound Off', 'info', 2000);
    });
    const isMuted = SoundManager.isMuted();
    soundBtn.textContent = isMuted ? '🔇' : '🔊';
  }

  const boardThemeSelect = document.getElementById('boardTheme');
  if (boardThemeSelect) {
    const saved = localStorage.getItem('ghBoardTheme') || 'classic';
    boardThemeSelect.value = saved;
    if (boardContainer) {
      ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
      boardContainer.classList.add(`board-${saved}`);
    }
    boardThemeSelect.addEventListener('change', e => {
      if (boardContainer) {
        ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
        boardContainer.classList.add(`board-${e.target.value}`);
      }
      localStorage.setItem('ghBoardTheme', e.target.value);
    });
  }
}

function startMatch() {
  clearAiTurn();
  state = createInitialState();
  state.settings = { side: sideSelect.value, opponent: opponentSelect.value, difficulty: difficultySelect.value };
  selectedNode = null;
  highlightedTargets.clear();

  document.getElementById('winOverlay')?.classList.remove('active');

  drawBoardLines();
  createBoardNodes();
  render();
  maybeTakeComputerTurn();
}

function createInitialState() {
  const board = Array(NODES).fill(EMPTY);
  [0, 4, 20, 24].forEach(i => { board[i] = TIGER; });
  return { board, turn: 'goat', goatsPlaced: 0, goatsCaptured: 0, winner: null, settings: { side: 'goat', opponent: 'human', difficulty: 'basic' } };
}

function createBoardNodes() {
  nodesContainer.innerHTML = '';
  for (let i = 0; i < NODES; i++) {
    const [row, col] = rc(i);
    const node = document.createElement('button');
    node.className = 'node empty';
    node.dataset.index = String(i);
    node.style.left = `${(col / (SIZE - 1)) * 100}%`;
    node.style.top = `${(row / (SIZE - 1)) * 100}%`;
    node.addEventListener('click', () => handleNodeClick(i));
    nodesContainer.appendChild(node);
  }
}

function drawBoardLines() {
  linesSvg.innerHTML = '';
  edges.forEach(([from, to]) => {
    const [r1, c1] = rc(from);
    const [r2, c2] = rc(to);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String((c1 / (SIZE - 1)) * 100));
    line.setAttribute('y1', String((r1 / (SIZE - 1)) * 100));
    line.setAttribute('x2', String((c2 / (SIZE - 1)) * 100));
    line.setAttribute('y2', String((r2 / (SIZE - 1)) * 100));
    linesSvg.appendChild(line);
  });
}

function handleNodeClick(index) {
  if (state.winner || isComputerTurn()) return;
  if (state.turn === 'goat') handleGoatTurn(index);
  else handleTigerTurn(index);
  render();
  maybeTakeComputerTurn();
}

function handleGoatTurn(index) {
  const inPlacement = state.goatsPlaced < 20;
  if (inPlacement) {
    if (state.board[index] !== EMPTY) return;
    state.board[index] = GOAT;
    state.goatsPlaced++;
    endTurnAndCheckWin();
    return;
  }
  if (selectedNode === null) {
    if (state.board[index] !== GOAT) return;
    selectedNode = index;
    highlightedTargets = new Set(getGoatMoves(index, state.board).map(m => m.to));
    return;
  }
  if (selectedNode === index) { clearSelection(); return; }
  const moves = getGoatMoves(selectedNode, state.board);
  const move = moves.find(m => m.to === index);
  if (!move) {
    if (state.board[index] === GOAT) { selectedNode = index; highlightedTargets = new Set(getGoatMoves(index, state.board).map(m => m.to)); }
    return;
  }
  applyMove(state, move, 'goat');
  endTurnAndCheckWin();
  clearSelection();
}

function handleTigerTurn(index) {
  if (selectedNode === null) {
    if (state.board[index] !== TIGER) return;
    selectedNode = index;
    highlightedTargets = new Set(getTigerMoves(index, state.board).map(m => m.to));
    return;
  }
  if (selectedNode === index) { clearSelection(); return; }
  const moves = getTigerMoves(selectedNode, state.board);
  const move = moves.find(m => m.to === index);
  if (!move) {
    if (state.board[index] === TIGER) { selectedNode = index; highlightedTargets = new Set(getTigerMoves(index, state.board).map(m => m.to)); }
    return;
  }
  applyMove(state, move, 'tiger');
  endTurnAndCheckWin();
  clearSelection();
}

function clearSelection() { selectedNode = null; highlightedTargets.clear(); }

function endTurnAndCheckWin() {
  state.winner = checkWinner(state);
  if (!state.winner) { state.turn = state.turn === 'goat' ? 'tiger' : 'goat'; state.winner = checkWinner(state); }
  if (state.winner) {
    const overlay = document.getElementById('winOverlay');
    const text = document.getElementById('winText');
    const winnerName = state.winner === 'tiger' ? 'Tigers' : 'Goats';
    if (text) text.textContent = state.winner === 'tiger' ? '🐅 Tigers Win!' : '🐐 Goats Win!';
    setTimeout(() => { if (overlay) overlay.classList.add('active'); }, 500);
    if (typeof SoundManager !== 'undefined') {
      SoundManager.play('winninggame');
      SoundManager.notifyWinningGame(winnerName, 'wins Tiger & Goat! 🏆');
      
          // Play winnigmatch.wav with controlled volume
          const winAudio = new Audio('/assets/winnigmatch.wav');
          winAudio.volume = Math.min(SoundManager.getVolume() * 0.6, 1);
          winAudio.play().catch(() => {});
      
          // Update match if in match mode
          if (typeof MatchManager !== 'undefined' && MatchManager.isActive()) {
            const winner = state.winner === 'tiger' ? 'player1' : 'player2';
            MatchManager.recordGameResult(winner);
          }
    }
    if (typeof showConfetti !== 'undefined') showConfetti(40);
    saveHistory();
  }
}

function saveHistory() {
  gameHistory.unshift({
    winner: state.winner === 'tiger' ? 'Tiger' : 'Goat',
    goatsCaptured: state.goatsCaptured,
    mode: state.settings.opponent,
    date: new Date().toLocaleString()
  });
  if (gameHistory.length > 20) gameHistory.pop();
  localStorage.setItem('tgHistory', JSON.stringify(gameHistory));
  renderHistory();
}

function renderHistory() {
  const panel = document.getElementById('historyPanel');
  if (!panel) return;
  if (gameHistory.length === 0) { panel.innerHTML = '<p class="text-muted text-xs">No games yet</p>'; return; }
  panel.innerHTML = gameHistory.slice(0, 10).map(h => `
    <div class="history-entry">
      <span class="history-result win">${h.winner === 'Tiger' ? '🐅' : '🐐'} ${h.winner} wins (${h.goatsCaptured} captured)</span>
      <span class="history-date">${h.date}</span>
    </div>
  `).join('');
}

function maybeTakeComputerTurn() {
  if (!isComputerTurn() || state.winner) return;
  clearAiTurn();
  aiTimeout = setTimeout(() => {
    const aiSide = getComputerSide();
    const move = chooseComputerMove(state, aiSide, state.settings.difficulty);
    if (!move) { state.winner = aiSide === 'goat' ? 'tiger' : 'goat'; render(); return; }
    applyMove(state, move, aiSide);
    endTurnAndCheckWin();
    clearSelection();
    render();
    maybeTakeComputerTurn();
  }, 360);
}

function clearAiTurn() { if (aiTimeout) { clearTimeout(aiTimeout); aiTimeout = null; } }
function isComputerTurn() { if (state.settings.opponent !== 'computer') return false; return state.turn === getComputerSide(); }
function getComputerSide() { return state.settings.side === 'goat' ? 'tiger' : 'goat'; }

function chooseComputerMove(s, side, diff) {
  const level = diff === 'easy' ? 'basic' : diff === 'impossible' ? 'hard' : diff;
  if (level === 'basic') return pickRandom(generateAllMoves(s, side));
  if (level === 'friendly') {
    if (Math.random() < 0.55) return pickRandom(generateAllMoves(s, side));
    return chooseMediumMove(s, side);
  }
  if (level === 'medium') return chooseMediumMove(s, side);
  return chooseHardMove(s, side);
}

function chooseMediumMove(s, side) {
  const moves = generateAllMoves(s, side);
  if (!moves.length) return null;
  if (side === 'tiger') { const caps = moves.filter(m => m.capture !== null); return caps.length ? pickRandom(caps) : pickRandom(moves); }
  const danger = getTigerCaptureLandingSpots(s.board);
  if (danger.length) {
    if (s.goatsPlaced < 20) { const b = moves.find(m => m.from === null && danger.includes(m.to)); if (b) return b; }
    else { const b = moves.find(m => danger.includes(m.to)); if (b) return b; }
  }
  return pickRandom(moves);
}

function chooseHardMove(s, aiSide) {
  const depth = s.goatsPlaced < 8 ? 2 : s.goatsPlaced < 20 ? 3 : 4;
  const { move } = minimaxRoot(s, aiSide, depth);
  return move;
}

function minimaxRoot(s, aiSide, depth) {
  const moves = generateAllMoves(s, aiSide);
  if (!moves.length) return { score: -99999, move: null };
  let bestScore = -Infinity, bestMove = moves[0], alpha = -Infinity;
  const beta = Infinity;
  for (const move of orderMoves(moves, aiSide)) {
    const ns = cloneState(s);
    applyMove(ns, move, aiSide);
    ns.winner = checkWinner(ns);
    if (!ns.winner) ns.turn = aiSide === 'goat' ? 'tiger' : 'goat';
    const score = minimaxEval(ns, aiSide, depth - 1, alpha, beta, false);
    if (score > bestScore) { bestScore = score; bestMove = move; }
    alpha = Math.max(alpha, bestScore);
  }
  return { score: bestScore, move: bestMove };
}

function minimaxEval(s, aiSide, depth, alpha, beta, maximizing) {
  const w = checkWinner(s);
  if (w || depth === 0) return evaluateBoard(s, aiSide, w);
  const side = maximizing ? aiSide : (aiSide === 'goat' ? 'tiger' : 'goat');
  const moves = generateAllMoves(s, side);
  if (!moves.length) return evaluateBoard(s, aiSide, side === 'goat' ? 'tiger' : 'goat');
  const ordered = orderMoves(moves, side).slice(0, 26);
  if (maximizing) {
    let val = -Infinity;
    for (const m of ordered) { const ns = cloneState(s); applyMove(ns, m, side); ns.turn = side === 'goat' ? 'tiger' : 'goat'; val = Math.max(val, minimaxEval(ns, aiSide, depth - 1, alpha, beta, false)); alpha = Math.max(alpha, val); if (alpha >= beta) break; }
    return val;
  }
  let val = Infinity;
  for (const m of ordered) { const ns = cloneState(s); applyMove(ns, m, side); ns.turn = side === 'goat' ? 'tiger' : 'goat'; val = Math.min(val, minimaxEval(ns, aiSide, depth - 1, alpha, beta, true)); beta = Math.min(beta, val); if (beta <= alpha) break; }
  return val;
}

function orderMoves(moves, side) {
  return [...moves].sort((a, b) => { const ac = a.capture !== null ? 1 : 0, bc = b.capture !== null ? 1 : 0; if (ac !== bc) return bc - ac; if (side === 'goat') return a.from === null ? -1 : 1; return 0; });
}

function evaluateBoard(s, aiSide, winner) {
  if (winner === 'tiger') return aiSide === 'tiger' ? 100000 : -100000;
  if (winner === 'goat') return aiSide === 'goat' ? 100000 : -100000;
  const tm = generateAllMoves(s, 'tiger').length, gm = generateAllMoves(s, 'goat').length, tr = countTrappedTigers(s.board);
  const ts = s.goatsCaptured * 140 + tm * 3 + tr * -20 + (20 - s.goatsPlaced) * 2;
  const gs = tr * 40 + gm * 2 + (20 - s.goatsCaptured) * 2;
  const net = ts - gs;
  return aiSide === 'tiger' ? net : -net;
}

function getTigerCaptureLandingSpots(board) {
  const spots = [];
  board.forEach((p, i) => { if (p !== TIGER) return; getTigerMoves(i, board).filter(m => m.capture !== null).forEach(m => { if (!spots.includes(m.to)) spots.push(m.to); }); });
  return spots;
}

function generateAllMoves(s, side) {
  const moves = [];
  if (side === 'goat') {
    if (s.goatsPlaced < 20) { s.board.forEach((p, i) => { if (p === EMPTY) moves.push({ from: null, to: i, capture: null }); }); return moves; }
    s.board.forEach((p, i) => { if (p === GOAT) moves.push(...getGoatMoves(i, s.board)); });
    return moves;
  }
  s.board.forEach((p, i) => { if (p === TIGER) moves.push(...getTigerMoves(i, s.board)); });
  return moves;
}

function getGoatMoves(from, board) { return adjacency[from].filter(to => board[to] === EMPTY).map(to => ({ from, to, capture: null })); }

function getTigerMoves(from, board) {
  const [row, col] = rc(from);
  const moves = [];
  adjacency[from].forEach(to => { if (board[to] === EMPTY) moves.push({ from, to, capture: null }); });
  DIRECTIONS.forEach(([dr, dc]) => {
    const mr = row + dr, mc = col + dc, lr = row + dr * 2, lc = col + dc * 2;
    if (!inBounds(mr, mc) || !inBounds(lr, lc)) return;
    const mid = idx(mr, mc), land = idx(lr, lc);
    if (!adjacency[from].includes(mid) || !adjacency[mid].includes(land)) return;
    if (board[mid] === GOAT && board[land] === EMPTY) moves.push({ from, to: land, capture: mid });
  });
  return moves;
}

function applyMove(s, move, side) {
  if (side === 'goat' && move.from === null) { s.board[move.to] = GOAT; s.goatsPlaced++; return; }
  if (move.from !== null) s.board[move.from] = EMPTY;
  s.board[move.to] = side === 'goat' ? GOAT : TIGER;
  if (side === 'tiger' && move.capture !== null) { s.board[move.capture] = EMPTY; s.goatsCaptured++; }
}

function checkWinner(s) {
  if (s.goatsCaptured >= 5) return 'tiger';
  if (generateAllMoves(s, 'tiger').length === 0) return 'goat';
  return null;
}

function countTrappedTigers(board) { let t = 0; board.forEach((p, i) => { if (p === TIGER && getTigerMoves(i, board).length === 0) t++; }); return t; }

function buildAdjacency() {
  const map = Array.from({ length: NODES }, () => []);
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    DIRECTIONS.forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (!inBounds(nr, nc)) return;
      const orth = Math.abs(dr) + Math.abs(dc) === 1;
      const diag = Math.abs(dr) === 1 && Math.abs(dc) === 1;
      if (orth || (diag && (r + c) % 2 === 0)) map[idx(r, c)].push(idx(nr, nc));
    });
  }
  return map;
}

function buildEdges(map) { const all = []; map.forEach((n, f) => n.forEach(t => { if (f < t) all.push([f, t]); })); return all; }

function render() {
  const nodes = nodesContainer.querySelectorAll('.node');
  nodes.forEach(node => {
    const i = Number(node.dataset.index);
    const piece = state.board[i];
    node.className = 'node';
    if (piece === TIGER) { node.classList.add('tiger'); node.textContent = tigerEmoji; }
    else if (piece === GOAT) { node.classList.add('goat'); node.textContent = goatEmoji; }
    else { node.classList.add('empty'); node.textContent = '•'; }
    if (selectedNode === i) node.classList.add('selected');
    if (highlightedTargets.has(i)) node.classList.add('target');
  });

  if (statusText) {
    const phase = state.goatsPlaced < 20 ? 'Placement' : 'Movement';
    if (state.winner) statusText.textContent = `Winner: ${state.winner === 'tiger' ? '🐅 Tiger' : '🐐 Goat'}!`;
    else if (isComputerTurn()) statusText.textContent = `Turn: ${capitalize(state.turn)} (${phase}) — AI thinking...`;
    else statusText.textContent = `Turn: ${capitalize(state.turn)} (${phase} phase)`;
  }
  if (goatsLeftText) goatsLeftText.textContent = `Goats left: ${Math.max(0, 20 - state.goatsPlaced)}`;
  if (capturedText) capturedText.textContent = `Captured: ${state.goatsCaptured} / 5`;
}

function idx(r, c) { return r * SIZE + c; }
function rc(i) { return [Math.floor(i / SIZE), i % SIZE]; }
function inBounds(r, c) { return r >= 0 && r < SIZE && c >= 0 && c < SIZE; }
function cloneState(s) { return { board: [...s.board], turn: s.turn, goatsPlaced: s.goatsPlaced, goatsCaptured: s.goatsCaptured, winner: s.winner, settings: { ...s.settings } }; }
function pickRandom(list) { return list.length ? list[Math.floor(Math.random() * list.length)] : null; }
function capitalize(v) { return v.charAt(0).toUpperCase() + v.slice(1); }
