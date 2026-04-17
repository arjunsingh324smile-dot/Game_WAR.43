/* =========================================================
   LUDO — Full Canvas Game (2-3-4 Players) + History + FS HUD
   by UPENDRA LABS
   ========================================================= */

(function() {
  'use strict';

  // Initialize sound manager
  SoundManager.init();
  SoundManager.autoStartBgMusic();

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  let W = 520, H = 520;
  let CS = W / 15;
  const ALL_THEMES = ['classic','wooden','neon','ocean','royal','midnight','emerald'];

  function resizeLudoCanvas() {
    const container = canvas.parentElement;
    const maxW = Math.min(container.clientWidth, 520);
    W = maxW; H = maxW;
    CS = W / 15;
    canvas.width = W;
    canvas.height = H;
    drawBoard();
  }
  window.addEventListener('resize', resizeLudoCanvas);
  document.addEventListener('fullscreenchange', () => {
    setTimeout(() => {
      resizeLudoCanvas();
      updateFsHUD();
    }, 50);
  });

  const PLAYER_COLORS = ['#ef4444', '#10b981', '#f59e0b', '#3b82f6'];
  const PLAYER_NAMES = ['Red', 'Green', 'Yellow', 'Blue'];
  const PLAYER_FILL_LIGHT = ['rgba(239,68,68,0.2)', 'rgba(16,185,129,0.2)', 'rgba(245,158,11,0.2)', 'rgba(59,130,246,0.2)'];

  const HOME_ZONES = [{ x:0, y:0 }, { x:9, y:0 }, { x:0, y:9 }, { x:9, y:9 }];
  const START_POS = [0, 13, 26, 39];
  const SAFE_SQUARES = [0, 8, 13, 21, 26, 34, 39, 47];

  // For 3 players: use indices 0 (Red), 1 (Green), 3 (Blue) — skip Yellow
  const THREE_PLAYER_MAP = [0, 1, 3];

  const MAIN_TRACK = [
    {x:6,y:1},{x:6,y:2},{x:6,y:3},{x:6,y:4},{x:6,y:5},
    {x:5,y:6},{x:4,y:6},{x:3,y:6},{x:2,y:6},{x:1,y:6},{x:0,y:6},
    {x:0,y:7},{x:1,y:7},
    {x:1,y:8},{x:2,y:8},{x:3,y:8},{x:4,y:8},{x:5,y:8},
    {x:6,y:9},{x:6,y:10},{x:6,y:11},{x:6,y:12},{x:6,y:13},{x:6,y:14},
    {x:7,y:14},{x:8,y:14},
    {x:8,y:13},{x:8,y:12},{x:8,y:11},{x:8,y:10},{x:8,y:9},
    {x:9,y:8},{x:10,y:8},{x:11,y:8},{x:12,y:8},{x:13,y:8},{x:14,y:8},
    {x:14,y:7},{x:13,y:7},
    {x:13,y:6},{x:12,y:6},{x:11,y:6},{x:10,y:6},{x:9,y:6},
    {x:8,y:5},{x:8,y:4},{x:8,y:3},{x:8,y:2},{x:8,y:1},{x:8,y:0},
    {x:7,y:0},{x:6,y:0}
  ];

  const HOME_STRETCHES = [
    [{x:7,y:1},{x:7,y:2},{x:7,y:3},{x:7,y:4},{x:7,y:5},{x:7,y:6}],
    [{x:1,y:7},{x:2,y:7},{x:3,y:7},{x:4,y:7},{x:5,y:7},{x:6,y:7}],
    [{x:7,y:13},{x:7,y:12},{x:7,y:11},{x:7,y:10},{x:7,y:9},{x:7,y:8}],
    [{x:13,y:7},{x:12,y:7},{x:11,y:7},{x:10,y:7},{x:9,y:7},{x:8,y:7}]
  ];

  const HOME_ENTRY = [50, 11, 24, 37];

  const statusText = document.getElementById('statusText');
  const diceBtn = document.getElementById('diceBtn');
  const diceVal = document.getElementById('diceValue');
  const winOverlay = document.getElementById('winOverlay');
  const winText = document.getElementById('winText');
  const winSubtext = document.getElementById('winSubtext');
  const boardContainer = document.getElementById('boardContainer');
  const gameModeSelect = document.getElementById('gameMode');
  const boardThemeSelect = document.getElementById('boardTheme');
  const playerCountSelect = document.getElementById('playerCount');
  const difficultyGroup = document.getElementById('difficultyGroup');
  const onlinePanel = document.getElementById('onlinePanel');
  const playerBar = document.getElementById('playerBar');

  let playerCount = 2;
  let activePlayerIndices = [0, 1]; // actual color indices used
  let mode = 'demo';
  let difficulty = 'basic';
  let turn = 0; // index into activePlayerIndices
  let gameActive = true;
  let rolling = false;
  let lastDice = 0;
  let waitingForPieceSelect = false;
  let movablePieces = [];
  let players = [];
  let gameHistory = JSON.parse(localStorage.getItem('ludoHistory') || '[]');

  const token_auth = AuthHelper.getToken();
  let socket;
  try { socket = io({ auth: { token: token_auth } }); } catch(e) { socket = null; }

  function normalizeDifficulty(level) {
    if (level === 'easy') return 'basic';
    if (level === 'impossible') return 'hard';
    return ['basic', 'friendly', 'medium', 'hard'].includes(level) ? level : 'medium';
  }

  function getActiveIndices(count) {
    if (count === 2) return [0, 1];
    if (count === 3) return [0, 1, 3]; // Red, Green, Blue (skip Yellow)
    return [0, 1, 2, 3];
  }

  function initPlayers() {
    players = [];
    activePlayerIndices = getActiveIndices(playerCount);
    for (const p of activePlayerIndices) {
      const tokens = [];
      for (let t = 0; t < 4; t++) tokens.push({ state: 'home', boardPos: -1, homeStretchPos: -1 });
      players.push({ colorIdx: p, tokens, finished: 0, color: PLAYER_COLORS[p], name: PLAYER_NAMES[p] });
    }
  }

  function drawBoard() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(15,23,42,0.9)';
    ctx.fillRect(0, 0, W, H);

    // Home zones (always draw all 4 for visual)
    for (let p = 0; p < 4; p++) {
      const hz = HOME_ZONES[p];
      ctx.fillStyle = PLAYER_FILL_LIGHT[p];
      ctx.fillRect(hz.x * CS, hz.y * CS, 6 * CS, 6 * CS);
      ctx.strokeStyle = PLAYER_COLORS[p] + '66';
      ctx.lineWidth = 2;
      ctx.strokeRect(hz.x * CS, hz.y * CS, 6 * CS, 6 * CS);

      // Home base circles for active players only
      const playerData = players.find(pl => pl.colorIdx === p);
      if (playerData) {
        for (let t = 0; t < 4; t++) {
          const px = hz.x + 1.5 + (t % 2) * 3;
          const py = hz.y + 1.5 + Math.floor(t / 2) * 3;
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath(); ctx.arc(px * CS, py * CS, CS * 0.6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Center
    ctx.fillStyle = 'rgba(99,102,241,0.1)';
    ctx.fillRect(6 * CS, 6 * CS, 3 * CS, 3 * CS);

    const triPoints = [[[6,6],[9,6],[7.5,7.5]], [[6,6],[6,9],[7.5,7.5]], [[6,9],[9,9],[7.5,7.5]], [[9,6],[9,9],[7.5,7.5]]];
    triPoints.forEach((pts, i) => {
      ctx.fillStyle = PLAYER_COLORS[i] + '40';
      ctx.beginPath(); ctx.moveTo(pts[0][0]*CS, pts[0][1]*CS); ctx.lineTo(pts[1][0]*CS, pts[1][1]*CS); ctx.lineTo(pts[2][0]*CS, pts[2][1]*CS); ctx.closePath(); ctx.fill();
    });

    // Main track
    MAIN_TRACK.forEach((cell, i) => {
      const x = cell.x * CS, y = cell.y * CS;
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let p = 0; p < 4; p++) { if (i === START_POS[p]) ctx.fillStyle = PLAYER_COLORS[p] + '44'; }
      if (SAFE_SQUARES.includes(i)) ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 0.5;
      ctx.strokeRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
      if (SAFE_SQUARES.includes(i)) {
        ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.font = `${CS * 0.5}px serif`; ctx.textAlign = 'center';
        ctx.fillText('★', x + CS/2, y + CS * 0.65);
      }
    });

    // Home stretches
    HOME_STRETCHES.forEach((stretch, p) => {
      stretch.forEach(cell => {
        const x = cell.x * CS, y = cell.y * CS;
        ctx.fillStyle = PLAYER_COLORS[p] + '22';
        ctx.fillRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
        ctx.strokeStyle = PLAYER_COLORS[p] + '44'; ctx.lineWidth = 0.5;
        ctx.strokeRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
      });
    });

    // Draw tokens
    players.forEach((player, pIdx) => {
      const p = player.colorIdx;
      player.tokens.forEach((tok, tIdx) => {
        let cx, cy;
        if (tok.state === 'home') {
          const hz = HOME_ZONES[p];
          cx = (hz.x + 1.5 + (tIdx % 2) * 3) * CS;
          cy = (hz.y + 1.5 + Math.floor(tIdx / 2) * 3) * CS;
        } else if (tok.state === 'board') {
          const cell = MAIN_TRACK[tok.boardPos];
          cx = cell.x * CS + CS/2; cy = cell.y * CS + CS/2;
        } else if (tok.state === 'homestretch') {
          const cell = HOME_STRETCHES[p][tok.homeStretchPos];
          cx = cell.x * CS + CS/2; cy = cell.y * CS + CS/2;
        } else if (tok.state === 'finished') {
          cx = 7.5 * CS + (tIdx - 1.5) * 8;
          cy = 7.5 * CS + (pIdx - 1) * 8;
        }
        if (cx === undefined) return;

        const isMovable = waitingForPieceSelect && turn === pIdx && movablePieces.includes(tIdx);
        if (isMovable) { ctx.shadowColor = 'white'; ctx.shadowBlur = 15; }
        else { ctx.shadowColor = player.color; ctx.shadowBlur = 6; }

        ctx.fillStyle = player.color;
        ctx.beginPath(); ctx.arc(cx, cy, CS * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.arc(cx, cy, CS * 0.15, 0, Math.PI * 2); ctx.fill();

        if (isMovable) {
          ctx.strokeStyle = 'white'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, CS * 0.45, 0, Math.PI * 2); ctx.stroke();
        }
      });
    });
  }

  function rollDice() { return 1 + Math.floor(Math.random() * 6); }

  function getMovableTokens(pIdx, dice) {
    const player = players[pIdx];
    const p = player.colorIdx;
    const movable = [];
    player.tokens.forEach((tok, idx) => {
      if (tok.state === 'finished') return;
      if (tok.state === 'home') { if (dice === 6) movable.push(idx); return; }
      if (tok.state === 'homestretch') {
        const newPos = tok.homeStretchPos + dice;
        if (newPos <= 5) movable.push(idx);
        return;
      }
      if (tok.state === 'board') {
        const stepsOnTrack = tok.boardPos >= START_POS[p] ? tok.boardPos - START_POS[p] : (52 - START_POS[p]) + tok.boardPos;
        const newSteps = stepsOnTrack + dice;
        if (newSteps > 51 + 6) return;
        if (stepsOnTrack <= 50 && newSteps > 50) { if (newSteps - 51 <= 5) movable.push(idx); return; }
        movable.push(idx);
      }
    });
    return movable;
  }

  function moveToken(pIdx, tokenIdx, dice) {
    const player = players[pIdx];
    const p = player.colorIdx;
    const tok = player.tokens[tokenIdx];
    let extraTurn = false;

    if (tok.state === 'home' && dice === 6) {
      tok.state = 'board'; tok.boardPos = START_POS[p]; extraTurn = true;
      SoundManager.play('move');
      extraTurn = checkKill(pIdx, tok.boardPos) || extraTurn;
    } else if (tok.state === 'board') {
      const stepsOnTrack = tok.boardPos >= START_POS[p] ? tok.boardPos - START_POS[p] : (52 - START_POS[p]) + tok.boardPos;
      const newSteps = stepsOnTrack + dice;
      if (newSteps > 50) {
        const homeSteps = newSteps - 51;
        tok.state = 'homestretch'; tok.homeStretchPos = homeSteps; tok.boardPos = -1;
        SoundManager.play('ladder');
        if (homeSteps === 5) {
          tok.state = 'finished'; player.finished++;
          SoundManager.play('coin');
          if (player.finished === 4) { endGame(pIdx); return; }
        }
      } else {
        tok.boardPos = (START_POS[p] + newSteps) % 52;
        SoundManager.play('move');
        extraTurn = checkKill(pIdx, tok.boardPos) || (dice === 6);
      }
    } else if (tok.state === 'homestretch') {
      tok.homeStretchPos += dice;
      SoundManager.play('move');
      if (tok.homeStretchPos === 5) {
        tok.state = 'finished'; player.finished++;
        SoundManager.play('coin');
        if (player.finished === 4) { endGame(pIdx); return; }
      }
    }

    drawBoard(); updateTokenStatus();
    if (extraTurn && gameActive) {
      statusText.textContent = `${player.name} gets an extra turn!`;
      updateFsHUD();
      if (mode === 'ai' && pIdx !== 0) setTimeout(() => aiTurn(), getAIDelay());
    } else { nextTurn(); }
  }

  function checkKill(pIdx, pos) {
    if (SAFE_SQUARES.includes(pos)) return false;
    let killed = false;
    players.forEach((otherPlayer, otherIdx) => {
      if (otherIdx === pIdx) return;
      otherPlayer.tokens.forEach(tok => {
        if (tok.state === 'board' && tok.boardPos === pos) {
          tok.state = 'home'; tok.boardPos = -1; killed = true;
          SoundManager.play('kill');
          statusText.textContent += ` 💥 Killed ${otherPlayer.name}'s token!`;
        }
      });
    });
    return killed;
  }

  function endGame(winnerIdx) {
    gameActive = false;
    winText.textContent = `🎉 ${players[winnerIdx].name} Wins!`;
    winSubtext.textContent = 'All 4 tokens reached home!';
    SoundManager.play('winninggame');
    SoundManager.notifyWinningGame(players[winnerIdx].name, 'wins Ludo! 🏆');
    
        // Play winnigmatch.wav with controlled volume
        const winAudio = new Audio('/assets/winnigmatch.wav');
        winAudio.volume = Math.min(SoundManager.getVolume() * 0.6, 1);
        winAudio.play().catch(() => {});
    
        // Update match if in match mode
        if (typeof MatchManager !== 'undefined' && MatchManager.isActive()) {
          MatchManager.recordGameResult(winnerIdx === 0 ? 'player1' : 'player2');
        }
    
    showConfetti(60);
    setTimeout(() => winOverlay.classList.add('active'), 500);

    gameHistory.unshift({ winner: players[winnerIdx].name, players: playerCount, mode, date: new Date().toLocaleString() });
    if (gameHistory.length > 20) gameHistory.pop();
    localStorage.setItem('ludoHistory', JSON.stringify(gameHistory));
    renderHistory();
  }

  function nextTurn() {
    let attempts = 0;
    do {
      turn = (turn + 1) % players.length;
      attempts++;
    } while (players[turn].finished === 4 && gameActive && attempts < players.length + 1);

    updatePlayerBarHighlight(); updateFsHUD();
    statusText.textContent = `${players[turn].name}'s turn — roll the dice!`;

    if (mode === 'ai' && turn !== 0 && gameActive) setTimeout(() => aiTurn(), getAIDelay());
  }

  function getAIDelay() {
    const level = normalizeDifficulty(difficulty);
    if (level === 'basic') return 1300;
    if (level === 'friendly') return 1000;
    if (level === 'medium') return 760;
    return 430;
  }

  function aiTurn() {
    if (!gameActive) return;
    const dice = rollDice();
    diceVal.textContent = dice; lastDice = dice;
    diceBtn.classList.add('rolling'); SoundManager.play('dice');

    setTimeout(() => {
      diceBtn.classList.remove('rolling');
      const movable = getMovableTokens(turn, dice);
      if (movable.length === 0) { statusText.textContent = `${players[turn].name} rolled ${dice} — no moves!`; nextTurn(); return; }

      let chosen;
      const level = normalizeDifficulty(difficulty);
      if (level === 'basic') chosen = movable[Math.floor(Math.random() * movable.length)];
      else chosen = pickAIToken(turn, dice, movable, level);

      statusText.textContent = `${players[turn].name} rolled ${dice}`;
      updateFsHUD(dice);
      moveToken(turn, chosen, dice);
    }, 500);
  }

  function pickAIToken(pIdx, dice, movable, level = 'medium') {
    const player = players[pIdx];
    const p = player.colorIdx;
    // Check for kills
    for (const idx of movable) {
      const tok = player.tokens[idx];
      if (tok.state === 'home' && dice === 6) {
        for (const other of players) {
          if (other === player) continue;
          if (other.tokens.some(t => t.state === 'board' && t.boardPos === START_POS[p] && !SAFE_SQUARES.includes(t.boardPos))) return idx;
        }
      }
      if (tok.state === 'board') {
        const steps = tok.boardPos >= START_POS[p] ? tok.boardPos - START_POS[p] : (52 - START_POS[p]) + tok.boardPos;
        const newSteps = steps + dice;
        if (newSteps <= 50) {
          const newPos = (START_POS[p] + newSteps) % 52;
          for (const other of players) {
            if (other === player) continue;
            if (other.tokens.some(t => t.state === 'board' && t.boardPos === newPos && !SAFE_SQUARES.includes(newPos))) return idx;
          }
        }
      }
    }
    if (dice === 6) { const home = movable.find(idx => player.tokens[idx].state === 'home'); if (home !== undefined) return home; }
    if (level === 'hard') {
      let bestIdx = movable[0], bestSteps = -1;
      for (const idx of movable) {
        const tok = player.tokens[idx];
        let steps = 0;
        if (tok.state === 'board') steps = tok.boardPos >= START_POS[p] ? tok.boardPos - START_POS[p] : (52 - START_POS[p]) + tok.boardPos;
        else if (tok.state === 'homestretch') steps = 51 + tok.homeStretchPos;
        if (steps > bestSteps) { bestSteps = steps; bestIdx = idx; }
      }
      return bestIdx;
    }

    if (level === 'friendly') {
      if (Math.random() < 0.45) {
        return movable[Math.floor(Math.random() * movable.length)];
      }
    }

    return movable[Math.floor(Math.random() * movable.length)];
  }

  // Canvas Click
  canvas.addEventListener('click', (e) => {
    if (!waitingForPieceSelect || !gameActive) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    const player = players[turn];
    const p = player.colorIdx;

    for (const tIdx of movablePieces) {
      const tok = player.tokens[tIdx];
      let cx, cy;
      if (tok.state === 'home') { const hz = HOME_ZONES[p]; cx = (hz.x + 1.5 + (tIdx % 2) * 3) * CS; cy = (hz.y + 1.5 + Math.floor(tIdx / 2) * 3) * CS; }
      else if (tok.state === 'board') { const cell = MAIN_TRACK[tok.boardPos]; cx = cell.x * CS + CS/2; cy = cell.y * CS + CS/2; }
      else if (tok.state === 'homestretch') { const cell = HOME_STRETCHES[p][tok.homeStretchPos]; cx = cell.x * CS + CS/2; cy = cell.y * CS + CS/2; }
      if (cx === undefined) continue;
      if (Math.sqrt((mx - cx) ** 2 + (my - cy) ** 2) < CS * 0.5) {
        waitingForPieceSelect = false; movablePieces = [];
        moveToken(turn, tIdx, lastDice);
        return;
      }
    }
  });

  // Dice Click
  diceBtn.addEventListener('click', () => {
    if (!gameActive || rolling || waitingForPieceSelect) return;
    if (mode === 'ai' && turn !== 0) return;
    SoundManager.play('dice'); rolling = true;
    diceBtn.classList.add('rolling');

    setTimeout(() => {
      rolling = false; diceBtn.classList.remove('rolling');
      const dice = rollDice(); lastDice = dice; diceVal.textContent = dice;
      const movable = getMovableTokens(turn, dice);
      statusText.textContent = `${players[turn].name} rolled ${dice}`;
      updateFsHUD(dice);

      if (movable.length === 0) {
        statusText.textContent += ' — no moves!';
        if (dice !== 6) nextTurn(); else { statusText.textContent += ' (6 but no moves)'; nextTurn(); }
        return;
      }
      if (movable.length === 1) { moveToken(turn, movable[0], dice); return; }
      waitingForPieceSelect = true; movablePieces = movable;
      statusText.textContent += ' — click a highlighted token';
      drawBoard();
    }, 500);
  });

  // UI
  function buildPlayerBar() {
    playerBar.innerHTML = '';
    players.forEach((player, pIdx) => {
      const div = document.createElement('div');
      div.className = 'player-info'; div.id = `pInfo${pIdx}`;
      div.innerHTML = `
        <div class="player-avatar" style="background:${player.color};">${player.name[0]}</div>
        <div>
          <div class="player-name">${mode === 'ai' && pIdx === 0 ? 'You' : (mode === 'ai' ? `AI (${difficulty})` : player.name)}</div>
          <div class="text-xs text-muted">${player.finished}/4 home</div>
        </div>
      `;
      playerBar.appendChild(div);
    });
    updatePlayerBarHighlight();
  }

  function updatePlayerBarHighlight() {
    players.forEach((_, i) => { const el = document.getElementById(`pInfo${i}`); if (el) el.classList.toggle('active', i === turn && gameActive); });
  }

  function updateTokenStatus() {
    const el = document.getElementById('tokenStatus');
    el.innerHTML = '';
    players.forEach(player => {
      const home = player.tokens.filter(t => t.state === 'home').length;
      const board = player.tokens.filter(t => t.state === 'board' || t.state === 'homestretch').length;
      el.innerHTML += `<div class="text-xs" style="color:${player.color};padding:4px 0;">${player.name}: 🏠${home} 🎯${board} ✅${player.finished}</div>`;
    });
  }

  function updateFsHUD(dice) {
    const fsTurn = document.getElementById('fsTurn');
    const fsDiceVal = document.getElementById('fsDiceVal');
    const fsPlayers = document.getElementById('fsPlayers');

    if (fsTurn) {
      fsTurn.textContent = gameActive ? `${players[turn].name}'s turn` : 'Game Over';
    }
    if (fsDiceVal && dice) fsDiceVal.textContent = dice;

    if (fsPlayers) {
      fsPlayers.innerHTML = players.map(p =>
        `<span style="color:${p.color};font-weight:700;font-size:0.8rem">${p.name}: ${p.finished}/4</span>`
      ).join('');
    }
  }

  // History
  function renderHistory() {
    const panel = document.getElementById('historyPanel');
    if (!panel) return;
    if (gameHistory.length === 0) { panel.innerHTML = '<p class="text-muted text-xs">No games yet</p>'; return; }
    panel.innerHTML = gameHistory.slice(0, 10).map(h => `
      <div class="history-entry">
        <span class="history-result win">🏆 ${h.winner} (${h.players}P)</span>
        <span class="history-date">${h.date}</span>
      </div>
    `).join('');
  }

  // Reset
  function resetGame() {
    playerCount = parseInt(playerCountSelect.value);
    if (mode === 'ai') { playerCount = 2; playerCountSelect.value = '2'; }
    turn = 0; gameActive = true; rolling = false; lastDice = 0;
    waitingForPieceSelect = false; movablePieces = [];
    diceVal.textContent = '-'; winOverlay.classList.remove('active');
    initPlayers(); buildPlayerBar(); updateTokenStatus(); drawBoard(); renderHistory();
    SoundManager.play('newgame');
    statusText.textContent = `${players[0].name}'s turn — roll the dice!`;
    updateFsHUD();
  }

  function updateModeUI() {
    const isAI = mode === 'ai', isOnline = mode === 'online';
    difficultyGroup.style.display = isAI ? 'flex' : 'none';
    onlinePanel.classList.toggle('hidden', !isOnline);
    playerCountSelect.disabled = isAI;
    if (isAI) playerCountSelect.value = '2';
  }

  // Events
  gameModeSelect.addEventListener('change', () => { mode = gameModeSelect.value; updateModeUI(); resetGame(); });
  playerCountSelect.addEventListener('change', () => { if (mode !== 'ai') resetGame(); });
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
    const m = !SoundManager.isMuted(); SoundManager.setMuted(m);
    document.getElementById('soundBtn').textContent = m ? '🔇' : '🔊';
  });

  document.getElementById('fullscreenBtn').addEventListener('click', () => FullScreenHelper.toggle(boardContainer));
  document.getElementById('fsDice')?.addEventListener('click', () => {
    if (!document.fullscreenElement) return;
    diceBtn.click();
  });
  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('playAgainBtn').addEventListener('click', resetGame);
  document.getElementById('clearHistBtn')?.addEventListener('click', () => {
    gameHistory = []; localStorage.removeItem('ludoHistory'); renderHistory(); Toast.info('History cleared');
  });

  // Online
  document.getElementById('createBtn')?.addEventListener('click', () => {
    if (!socket) { Toast.error('Socket not available'); return; }
    socket.emit('ludo:createRoom', { entryFee: Number(document.getElementById('entryFee').value || 0) }, res => {
      if (res?.ok) Toast.success('Room created!'); else Toast.error(res?.message || 'Failed');
    });
  });
  document.getElementById('joinBtn')?.addEventListener('click', () => {
    if (!socket) return;
    socket.emit('ludo:joinRoom', { roomCode: document.getElementById('roomCode').value.trim().toUpperCase() }, res => {
      if (res?.ok) Toast.success('Joined!'); else Toast.error(res?.message || 'Failed');
    });
  });

  // Init
  const savedTheme = localStorage.getItem('ghBoardTheme') || 'classic';
  boardThemeSelect.value = savedTheme;
  ALL_THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
  boardContainer.classList.add(`board-${savedTheme}`);

  initPlayers(); buildPlayerBar(); updateTokenStatus(); resizeLudoCanvas(); renderHistory(); updateFsHUD();
  statusText.textContent = `${players[0].name}'s turn — roll the dice!`;

  GameSetup.attachGameStatusBar('.game-main');
  GameSetup.hideSetupControls(['#gameMode', '#playerCount', '#difficultyGroup']);

  // Show welcome screen
  if (typeof GameSetup !== 'undefined') {
    const welcomeOverlay = GameSetup.createWelcomeScreen('Ludo', '🎲', ['local', 'computer', 'match', 'online'], {
      local: (cfg = {}) => {
        mode = 'local';
        playerCountSelect.value = String(cfg.players || 2);
        gameModeSelect.value = 'local';
        updateModeUI();
        resetGame();
        GameSetup.applySetupStatus({ mode: 'local', players: Number(playerCountSelect.value || 2) });
      },
      computer: (cfg = {}) => {
        mode = 'ai';
        difficulty = normalizeDifficulty(cfg.difficulty || 'medium');
        gameModeSelect.value = 'ai';
        updateModeUI();
        resetGame();
        GameSetup.applySetupStatus({ mode: 'computer', difficulty });
      },
      match: (cfg = {}) => {
        mode = 'ai';
        difficulty = normalizeDifficulty(cfg.difficulty || 'medium');
        gameModeSelect.value = mode;
        if (typeof MatchManager !== 'undefined') {
          MatchManager.startMatch('Ludo', {
            count: cfg.count || 3,
            player1Name: 'Player 1',
            player2Name: `AI (${difficulty})`
          });
        }
        updateModeUI();
        resetGame();
        GameSetup.applySetupStatus({ mode: 'match', difficulty, count: cfg.count || 3 });
        if (typeof Toast !== 'undefined') Toast.info(`🏆 Match Mode: ${cfg.count || 3} games`);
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
  }

})();
