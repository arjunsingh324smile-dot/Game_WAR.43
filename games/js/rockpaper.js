const EMOJI = { rock: '✊', paper: '📄', scissors: '✂️' };
const OPTIONS = ['rock', 'paper', 'scissors'];

let state = {
  mode: 'human',
  difficulty: 'easy',
  totalRounds: 1,
  currentRound: 1,
  p1Score: 0,
  p2Score: 0,
  p1Move: null,
  p2Move: null,
  status: 'setup' // 'setup', 'playing', 'finished'
};

// Elements
const modeSelect = document.getElementById('mode-select');
const diffSelect = document.getElementById('difficulty-select');
const roundsSelect = document.getElementById('rounds-select');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');

const setupPanel = document.getElementById('setup-panel');
const playPanel = document.getElementById('play-panel');
const resultMessage = document.getElementById('result-message');

const p1Display = document.getElementById('p1-display');
const p2Display = document.getElementById('p2-display');
const p1Controls = document.getElementById('p1-controls');
const p2Controls = document.getElementById('p2-controls');
const p2TurnMsg = document.getElementById('p2-turn-msg');

const p1ScoreEl = document.getElementById('p1-score');
const p2ScoreEl = document.getElementById('p2-score');
const currentRndEl = document.getElementById('current-round');
const totalRndEl = document.getElementById('total-rounds');

const winOverlay = document.getElementById('winOverlay');
const winText = document.getElementById('winText');
const playAgainBtn = document.getElementById('playAgainBtn');

// Sockets
let socket = null;
let currentRoomCode = null;

function init() {
  initGameHubUI();
  initSocket();

  startBtn.addEventListener('click', startMatch);
  resetBtn.addEventListener('click', resetToSetup);
  playAgainBtn.addEventListener('click', resetToSetup);

  document.querySelectorAll('.js-move-btn').forEach(btn => {
    btn.addEventListener('click', () => handleMove('p1', btn.dataset.move));
  });
  document.querySelectorAll('.js-move2-btn').forEach(btn => {
    btn.addEventListener('click', () => handleMove('p2', btn.dataset.move));
  });

  modeSelect.addEventListener('change', (e) => {
    state.mode = e.target.value;
    const isOnline = state.mode === 'online';
    document.getElementById('onlinePanel').classList.toggle('hidden', !isOnline);
    diffSelect.disabled = state.mode !== 'computer';
  });
  
  diffSelect.disabled = true; // Default human
}

function initGameHubUI() {
  const fsBtn = document.getElementById('fullscreenBtn');
  if(fsBtn) fsBtn.addEventListener('click', () => FullScreenHelper.toggle());

  const setBtn = document.getElementById('settingsGameBtn');
  if(setBtn) setBtn.addEventListener('click', () => SettingsModal.open());

  const boardThemeSelect = document.getElementById('boardTheme');
  if(boardThemeSelect) {
    boardThemeSelect.value = BoardThemeManager.get();
    boardThemeSelect.addEventListener('change', e => BoardThemeManager.set(e.target.value));
  }
}

function initSocket() {
  if (typeof io === 'undefined') return;
  socket = io();
  
  document.getElementById('createBtn')?.addEventListener('click', () => {
    if (!AuthHelper.isLoggedIn()) return Toast.error('Login required');
    const fee = document.getElementById('entryFee')?.value || 0;
    socket.emit('rockpaper:createRoom', { entryFee: fee }, res => {
      if (!res.ok) return Toast.error(res.message);
      currentRoomCode = res.state.roomCode;
      document.getElementById('inviteBox').textContent = res.state.inviteLink || res.state.roomCode;
      document.getElementById('inviteBox').classList.remove('hidden');
      Toast.success('Room created!');
    });
  });

  document.getElementById('joinBtn')?.addEventListener('click', () => {
    if (!AuthHelper.isLoggedIn()) return Toast.error('Login required');
    const code = document.getElementById('roomCode')?.value;
    if (!code) return;
    socket.emit('rockpaper:joinRoom', { roomCode: code }, res => {
      if (!res.ok) return Toast.error(res.message);
      currentRoomCode = res.state.roomCode;
      Toast.success('Joined room!');
    });
  });
}

function startMatch() {
  state.mode = modeSelect.value;
  state.difficulty = diffSelect.value;
  state.totalRounds = parseInt(roundsSelect.value);
  state.currentRound = 1;
  state.p1Score = 0;
  state.p2Score = 0;
  state.status = 'playing';

  setupPanel.classList.add('hidden');
  playPanel.classList.remove('hidden');
  winOverlay.classList.remove('active');
  
  updateScoreBoard();
  startNextRound();
}

function resetToSetup() {
  state.status = 'setup';
  setupPanel.classList.remove('hidden');
  playPanel.classList.add('hidden');
  winOverlay.classList.remove('active');
}

function startNextRound() {
  state.p1Move = null;
  state.p2Move = null;
  p1Display.textContent = '❓';
  p2Display.textContent = '❓';
  resultMessage.textContent = `Round ${state.currentRound}: Choose your move!`;
  resultMessage.style.color = "var(--text-main)";

  p1Controls.classList.remove('hidden');
  
  if (state.mode === 'human') {
    p2TurnMsg.classList.add('hidden');
    p2Controls.classList.add('hidden');
  } else if (state.mode === 'computer') {
    p2TurnMsg.classList.add('hidden');
    p2Controls.classList.add('hidden');
  }
}

function handleMove(player, move) {
  if (state.status !== 'playing') return;

  if (player === 'p1') {
    state.p1Move = move;
    p1Display.textContent = '🔒'; // Hide actual move for secrecy in local Pvp
    
    if (state.mode === 'computer') {
      state.p2Move = getComputerMove(move);
      resolveRound();
    } else if (state.mode === 'human') {
      p1Controls.classList.add('hidden');
      resultMessage.textContent = "Player 2's turn...";
      p2Controls.classList.remove('hidden');
    }
  } else if (player === 'p2') {
    state.p2Move = move;
    resolveRound();
  }
}

function getComputerMove(playerMove) {
  if (state.difficulty === 'impossible') {
    if (playerMove === 'rock') return 'paper';
    if (playerMove === 'paper') return 'scissors';
    return 'rock';
  }
  // Basic random for now
  return OPTIONS[Math.floor(Math.random() * OPTIONS.length)];
}

function getWinner(a, b) {
  if (a === b) return 'draw';
  if (
    (a === 'rock' && b === 'scissors') ||
    (a === 'paper' && b === 'rock') ||
    (a === 'scissors' && b === 'paper')
  ) return 'p1';
  return 'p2';
}

function resolveRound() {
  p1Controls.classList.add('hidden');
  p2Controls.classList.add('hidden');

  p1Display.textContent = EMOJI[state.p1Move];
  p2Display.textContent = EMOJI[state.p2Move];

  const winner = getWinner(state.p1Move, state.p2Move);
  
  if (winner === 'draw') {
    resultMessage.textContent = "Draw!";
    resultMessage.style.color = "gray";
  } else if (winner === 'p1') {
    resultMessage.textContent = "Player 1 wins round!";
    resultMessage.style.color = "var(--color-success)";
    state.p1Score++;
  } else {
    resultMessage.textContent = "Player 2 wins round!";
    resultMessage.style.color = "var(--color-danger)";
    state.p2Score++;
  }

  updateScoreBoard();

  if (state.p1Score > state.totalRounds / 2 || state.p2Score > state.totalRounds / 2 || state.currentRound >= state.totalRounds) {
     setTimeout(declareMatchWinner, 1500);
  } else {
     state.currentRound++;
     setTimeout(startNextRound, 2000);
  }
}

function declareMatchWinner() {
  state.status = 'finished';
  if (state.p1Score === state.p2Score) {
     winText.textContent = "Match Ended in Draw!";
  } else if (state.p1Score > state.p2Score) {
     winText.textContent = "Player 1 Wins Match! 🎉";
  } else {
     winText.textContent = "Player 2 Wins Match! 🎉";
  }
  winOverlay.classList.add('active');
  
  if (SoundManager) SoundManager.play('win');
}

function updateScoreBoard() {
  p1ScoreEl.textContent = state.p1Score;
  p2ScoreEl.textContent = state.p2Score;
  currentRndEl.textContent = Math.min(state.currentRound, state.totalRounds);
  totalRndEl.textContent = state.totalRounds;
}

init();
