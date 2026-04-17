/* =========================================================
   ROCK PAPER SCISSORS — Full Game with History + Animation
   by UPENDRA LABS
   ========================================================= */

// Initialize sound manager
SoundManager.init();
SoundManager.autoStartBgMusic();

const EMOJI = { rock: '✊', paper: '📄', scissors: '✂️' };
const OPTIONS = ['rock', 'paper', 'scissors'];
const ALL_THEMES = ['classic','wooden','neon','ocean','royal','midnight','emerald'];

let state = {
  mode: 'human', difficulty: 'basic', totalRounds: 1, currentRound: 1,
  p1Score: 0, p2Score: 0, p1Move: null, p2Move: null, status: 'setup'
};

function normalizeDifficulty(level) {
  if (level === 'easy') return 'basic';
  if (level === 'impossible') return 'hard';
  return ['basic', 'friendly', 'medium', 'hard'].includes(level) ? level : 'medium';
}

let gameHistory = JSON.parse(localStorage.getItem('rpsHistory') || '[]');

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
const boardContainer = document.getElementById('boardContainer');
const countdown = document.getElementById('countdown');

let socket = null, currentRoomCode = null;

function init() {
  initGameHubUI();
  initSocket();

  startBtn.addEventListener('click', startMatch);
  resetBtn.addEventListener('click', resetToSetup);
  playAgainBtn.addEventListener('click', resetToSetup);

  document.querySelectorAll('.js-move-btn').forEach(btn => btn.addEventListener('click', () => handleMove('p1', btn.dataset.move)));
  document.querySelectorAll('.js-move2-btn').forEach(btn => btn.addEventListener('click', () => handleMove('p2', btn.dataset.move)));

  modeSelect.addEventListener('change', e => {
    state.mode = e.target.value;
    const isOnline = state.mode === 'online';
    document.getElementById('onlinePanel').classList.toggle('hidden', !isOnline);
    diffSelect.disabled = state.mode !== 'computer';
    updateLabels();
  });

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

  document.getElementById('clearHistoryBtn')?.addEventListener('click', () => {
    gameHistory = [];
    localStorage.removeItem('rpsHistory');
    renderHistory();
    Toast.info('History cleared');
  });

  renderHistory();

  GameSetup.attachGameStatusBar('.game-main');
  GameSetup.hideSetupControls(['#mode-select', '#difficulty-select', '#rounds-select']);

  // Show welcome screen
  if (typeof GameSetup !== 'undefined') {
    const welcomeOverlay = GameSetup.createWelcomeScreen('Rock Paper Scissors', '✊📄✂️', ['local', 'computer', 'match', 'online'], {
      local: (cfg = {}) => {
        state.mode = 'human';
        modeSelect.value = 'human';
        diffSelect.disabled = true;
        roundsSelect.value = String(cfg.count || 3);
        startMatch();
        GameSetup.applySetupStatus({ mode: 'local', players: cfg.players || 2 });
      },
      computer: (cfg = {}) => {
        state.mode = 'computer';
        modeSelect.value = 'computer';
        diffSelect.disabled = false;
        diffSelect.value = normalizeDifficulty(cfg.difficulty || 'medium');
        roundsSelect.value = '3';
        startMatch();
        GameSetup.applySetupStatus({ mode: 'computer', difficulty: diffSelect.value });
      },
      match: (cfg = {}) => {
        state.mode = 'computer';
        state.difficulty = normalizeDifficulty(cfg.difficulty || 'medium');
        modeSelect.value = state.mode;
        diffSelect.value = state.difficulty;
        const matchRounds = [1, 3, 5, 7].includes(cfg.count) ? cfg.count : 7;
        roundsSelect.value = String(matchRounds);
        if (typeof MatchManager !== 'undefined') {
          MatchManager.startMatch('Rock Paper Scissors', {
            count: cfg.count || 3,
            player1Name: 'Player 1',
            player2Name: `AI (${state.difficulty})`
          });
        }
        startMatch();
        GameSetup.applySetupStatus({ mode: 'match', difficulty: state.difficulty, count: cfg.count || 3 });
        if (typeof Toast !== 'undefined') Toast.info(`🏆 Match Mode: ${cfg.count || 3} games`);
      },
      online: () => {
        state.mode = 'online';
        modeSelect.value = 'online';
        startMatch();
        GameSetup.applySetupStatus({ mode: 'online' });
      }
    });

    // Add music selector
    GameSetup.showMusicSelector('.game-sidebar');
  }
}

function initGameHubUI() {
  const fsBtn = document.getElementById('fullscreenBtn');
  if (fsBtn) fsBtn.addEventListener('click', () => FullScreenHelper.toggle(boardContainer));

  const setBtn = document.getElementById('settingsGameBtn');
  if (setBtn) setBtn.addEventListener('click', () => SettingsModal.open());

  const boardThemeSelect = document.getElementById('boardTheme');
  if (boardThemeSelect) {
    const saved = localStorage.getItem('ghBoardTheme') || 'classic';
    boardThemeSelect.value = saved;
    ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
    boardContainer.classList.add(`board-${saved}`);
    boardThemeSelect.addEventListener('change', e => {
      ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
      boardContainer.classList.add(`board-${e.target.value}`);
      localStorage.setItem('ghBoardTheme', e.target.value);
    });
  }
}

function initSocket() {
  if (typeof io === 'undefined') return;
  socket = io();
  document.getElementById('createBtn')?.addEventListener('click', () => {
    const fee = document.getElementById('entryFee')?.value || 0;
    const rnds = document.getElementById('roundsSelect')?.value || 1;
    socket.emit('rockpaper:createRoom', { entryFee: fee, totalRounds: rnds }, res => {
      if (!res.ok) return Toast.error(res.message);
      currentRoomCode = res.state.roomCode;
      document.getElementById('inviteBox').textContent = res.state.inviteLink || res.state.roomCode;
      document.getElementById('inviteBox').classList.remove('hidden');
      Toast.success('Room created!');
      applyOnlineState(res.state);
    });
  });
  document.getElementById('joinBtn')?.addEventListener('click', () => {
    const code = document.getElementById('roomCode')?.value;
    if (!code) return;
    socket.emit('rockpaper:joinRoom', { roomCode: code }, res => {
      if (!res.ok) return Toast.error(res.message);
      currentRoomCode = res.state.roomCode;
      Toast.success('Joined!');
      applyOnlineState(res.state);
    });
  });
  
  socket.on('rockpaper:state', state => {
    if (state.roomCode === currentRoomCode && state.status !== 'setup') {
        applyOnlineState(state);
    }
  });
}

function applyOnlineState(serverState) {
  state.status = 'playing';
  state.mode = 'online';
  state.totalRounds = serverState.totalRounds || 1;
  state.currentRound = serverState.round || 1;
  
  setupPanel.classList.add('hidden');
  playPanel.classList.remove('hidden');
  winOverlay.classList.remove('active');
  
  const me = serverState.players.find(p => p.userId === AuthHelper.getUser()?.id) || serverState.players[0];
  const opp = serverState.players.find(p => p.userId !== AuthHelper.getUser()?.id) || serverState.players[1] || { username: 'Waiting...' };
  
  document.getElementById('p1-arena-name').textContent = me.username;
  document.getElementById('p2-arena-name').textContent = opp.username;
  
  state.p1Score = me.score || 0;
  state.p2Score = opp?.score || 0;
  updateScoreBoard();
  
  if (serverState.status === 'finished' && serverState.lastReveal) {
      // It's finished
      resolveOnlineRound(serverState.lastReveal, true, serverState.matchWinnerUserId, me.userId);
  } else if (serverState.lastReveal) {
      // Round reveal
      resolveOnlineRound(serverState.lastReveal, false, null, me.userId);
  } else {
      // active round
      if (me.hasMoved) {
         p1Controls.style.display = 'none';
         p1Display.textContent = '🔒';
         resultMessage.textContent = 'Waiting for opponent...';
         p2Display.textContent = opp.hasMoved ? '🔒' : '❓';
      } else {
         startNextRound();
         p1Controls.style.display = 'flex';
         p2Display.textContent = opp.hasMoved ? '🔒' : '❓';
      }
  }
}

function resolveOnlineRound(reveal, isMatchOver, winnerId, myUserId) {
  p1Controls.style.display = 'none';
  p2Controls.style.display = 'none';
  
  const myMoveStr = reveal.winnerIndex === 0 ? reveal.p1Move : reveal.p2Move; // Simplified, assuming server saves absolute moves (wait, server saves p1Move as player[0]'s move)
  // Actually from server: reveal.p1Move and reveal.p2Move. We need to map to me/opp.
  const iAmP1 = reveal.p1Move !== undefined; // we'll just show them visually. In symmetric state, let's just display emojis.
  p1Display.textContent = EMOJI[reveal.p1Move] || '❓';
  p2Display.textContent = EMOJI[reveal.p2Move] || '❓';
  resultMessage.textContent = 'Round results!';
  
  if (isMatchOver) {
    setTimeout(() => {
        let matchWinText = winnerId === myUserId ? 'You Win!' : winnerId ? 'Opponent Wins!' : 'Draw!';
        document.getElementById('winText').textContent = matchWinText;
        if (typeof SoundManager !== 'undefined') {
          SoundManager.play('winninggame');
          if (matchWinText !== 'Draw!') {
            const playerName = winnerId === myUserId ? 'You' : 'Opponent';
            SoundManager.notifyWinningGame(playerName, 'wins the match! 🏆');
          }
        }
        winOverlay.classList.add('active');
    }, 1500);
  }
}

function updateLabels() {
  const p1Label = document.getElementById('p1-label');
  const p2Label = document.getElementById('p2-label');
  const p1ArenaName = document.getElementById('p1-arena-name');
  const p2ArenaName = document.getElementById('p2-arena-name');
  if (state.mode === 'computer') {
    if (p1Label) p1Label.textContent = 'You';
    if (p2Label) p2Label.textContent = 'AI';
    if (p1ArenaName) p1ArenaName.textContent = 'You';
    if (p2ArenaName) p2ArenaName.textContent = 'AI';
  } else {
    if (p1Label) p1Label.textContent = 'Player 1';
    if (p2Label) p2Label.textContent = 'Player 2';
    if (p1ArenaName) p1ArenaName.textContent = 'Player 1';
    if (p2ArenaName) p2ArenaName.textContent = 'Player 2';
  }
}

function startMatch() {
  state.mode = modeSelect.value;
  state.difficulty = normalizeDifficulty(diffSelect.value);
  state.totalRounds = parseInt(roundsSelect.value);
  state.currentRound = 1;
  state.p1Score = 0;
  state.p2Score = 0;
  state.status = 'playing';
  updateLabels();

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
  resultMessage.style.color = '';

  p1Controls.classList.remove('hidden');
  p1Controls.style.display = 'flex';
  p2TurnMsg.classList.add('hidden');
  p2Controls.classList.add('hidden');
  p2Controls.style.display = 'none';
  countdown.classList.add('hidden');

  // Remove selection highlights
  document.querySelectorAll('.rps-choice-btn').forEach(b => b.classList.remove('selected'));
}

function handleMove(player, move) {
  if (state.status !== 'playing') return;

  if (state.mode === 'online') {
    if (player === 'p1') {
      socket.emit('rockpaper:move', { roomCode: currentRoomCode, move }, res => {
        if (!res.ok) Toast.error(res.message);
        else {
          document.querySelectorAll('.js-move-btn').forEach(b => b.classList.toggle('selected', b.dataset.move === move));
        }
      });
    }
    return;
  }

  if (player === 'p1') {
    state.p1Move = move;
    // Highlight selected
    document.querySelectorAll('.js-move-btn').forEach(b => b.classList.toggle('selected', b.dataset.move === move));

    if (state.mode === 'computer') {
      p1Controls.style.display = 'none';
      // Show countdown
      showCountdown(() => {
        state.p2Move = getComputerMove(move);
        resolveRound();
      });
    } else if (state.mode === 'human') {
      p1Controls.style.display = 'none';
      p1Display.textContent = '🔒';
      resultMessage.textContent = "Player 2's turn — look away P1!";
      p2TurnMsg.classList.remove('hidden');
      p2Controls.classList.remove('hidden');
      p2Controls.style.display = 'flex';
    }
  } else if (player === 'p2') {
    state.p2Move = move;
    document.querySelectorAll('.js-move2-btn').forEach(b => b.classList.toggle('selected', b.dataset.move === move));
    p2Controls.style.display = 'none';
    p2TurnMsg.classList.add('hidden');
    showCountdown(() => resolveRound());
  }
}

function showCountdown(callback) {
  countdown.classList.remove('hidden');
  let count = 3;
  countdown.textContent = count;
  const interval = setInterval(() => {
    count--;
    if (count > 0) {
      countdown.textContent = count;
    } else {
      clearInterval(interval);
      countdown.classList.add('hidden');
      callback();
    }
  }, 600);
}

function getComputerMove(playerMove) {
  const counterMove = playerMove === 'rock' ? 'paper' : playerMove === 'paper' ? 'scissors' : 'rock';
  const loseMove = playerMove === 'rock' ? 'scissors' : playerMove === 'paper' ? 'rock' : 'paper';
  const randomMove = OPTIONS[Math.floor(Math.random() * OPTIONS.length)];
  const level = normalizeDifficulty(state.difficulty);

  if (level === 'hard') {
    if (Math.random() < 0.82) return counterMove;
    return randomMove;
  }
  if (level === 'medium') {
    if (Math.random() < 0.56) return counterMove;
    return randomMove;
  }
  if (level === 'friendly') {
    if (Math.random() < 0.22) return counterMove;
    if (Math.random() < 0.2) return loseMove;
    return randomMove;
  }
  return randomMove;
}

function getWinner(a, b) {
  if (a === b) return 'draw';
  if ((a === 'rock' && b === 'scissors') || (a === 'paper' && b === 'rock') || (a === 'scissors' && b === 'paper')) return 'p1';
  return 'p2';
}

function resolveRound() {
  p1Controls.style.display = 'none';
  p2Controls.style.display = 'none';

  // Reveal with animation
  p1Display.style.transform = 'scale(0.5)';
  p2Display.style.transform = 'scale(0.5)';
  p1Display.textContent = EMOJI[state.p1Move];
  p2Display.textContent = EMOJI[state.p2Move];
  setTimeout(() => {
    p1Display.style.transform = 'scale(1)';
    p2Display.style.transform = 'scale(1)';
  }, 100);

  const winner = getWinner(state.p1Move, state.p2Move);
  const p1Label = state.mode === 'computer' ? 'You' : 'Player 1';
  const p2Label = state.mode === 'computer' ? 'AI' : 'Player 2';

  if (winner === 'draw') {
    resultMessage.textContent = "🤝 It's a Draw!";
    resultMessage.style.color = 'var(--warning)';
  } else if (winner === 'p1') {
    resultMessage.textContent = `🎉 ${p1Label} wins round!`;
    resultMessage.style.color = 'var(--color-success)';
    state.p1Score++;
  } else {
    resultMessage.textContent = `🎉 ${p2Label} wins round!`;
    resultMessage.style.color = 'var(--color-danger)';
    state.p2Score++;
  }

  updateScoreBoard();

  const needWins = Math.ceil(state.totalRounds / 2);
  if (state.p1Score >= needWins || state.p2Score >= needWins || state.currentRound >= state.totalRounds) {
    setTimeout(declareMatchWinner, 1800);
  } else {
    state.currentRound++;
    setTimeout(startNextRound, 2200);
  }
}

function declareMatchWinner() {
  state.status = 'finished';
  const p1Label = state.mode === 'computer' ? 'You' : 'Player 1';
  const p2Label = state.mode === 'computer' ? 'AI' : 'Player 2';

  let winnerName;
  if (state.p1Score === state.p2Score) {
    winText.textContent = "🤝 Match is a Draw!";
    winnerName = 'Draw';
  } else if (state.p1Score > state.p2Score) {
    winText.textContent = `🎉 ${p1Label} Wins the Match!`;
    winnerName = p1Label;
  } else {
    winText.textContent = `🎉 ${p2Label} Wins the Match!`;
    winnerName = p2Label;
  }
  winOverlay.classList.add('active');
  if (typeof SoundManager !== 'undefined') {
    SoundManager.play('winninggame');
    if (winnerName !== 'Draw') {
      SoundManager.notifyWinningGame(winnerName, 'wins Rock Paper Scissors! 🏆');
      
          // Play winnigmatch.wav with controlled volume
          const winAudio = new Audio('/assets/winnigmatch.wav');
          winAudio.volume = Math.min(SoundManager.getVolume() * 0.6, 1);
          winAudio.play().catch(() => {});
      
          // Update match if in match mode
          if (typeof MatchManager !== 'undefined' && MatchManager.isActive()) {
            const winner = state.p1Score > state.p2Score ? 'player1' : 'player2';
            MatchManager.recordGameResult(winner);
          }
    }
  }
  if (typeof showConfetti !== 'undefined') showConfetti(40);

  // Save history
  gameHistory.unshift({
    winner: winnerName,
    score: `${state.p1Score}-${state.p2Score}`,
    mode: state.mode,
    rounds: state.totalRounds,
    date: new Date().toLocaleString()
  });
  if (gameHistory.length > 20) gameHistory.pop();
  localStorage.setItem('rpsHistory', JSON.stringify(gameHistory));
  renderHistory();
}

function updateScoreBoard() {
  p1ScoreEl.textContent = state.p1Score;
  p2ScoreEl.textContent = state.p2Score;
  currentRndEl.textContent = Math.min(state.currentRound, state.totalRounds);
  totalRndEl.textContent = state.totalRounds;
}

function renderHistory() {
  const panel = document.getElementById('historyPanel');
  if (!panel) return;
  if (gameHistory.length === 0) { panel.innerHTML = '<p class="text-muted text-xs">No games yet</p>'; return; }
  panel.innerHTML = gameHistory.slice(0, 10).map(h => `
    <div class="history-entry">
      <span class="history-result ${h.winner === 'Draw' ? 'draw' : 'win'}">${h.winner === 'Draw' ? '🤝' : '🏆'} ${h.winner} (${h.score})</span>
      <span class="history-date">${h.date}</span>
    </div>
  `).join('');
}

init();
