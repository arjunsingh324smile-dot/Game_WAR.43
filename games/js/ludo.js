/* =========================================================
   LUDO — Full Canvas Game Engine (2-4 Players)
   by UPENDRA LABS
   ========================================================= */

(function() {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 520, H = 520;
  const CS = W / 15; // cell size ~34.67

  // Colors for 4 players
  const PLAYER_COLORS = ['#ef4444', '#10b981', '#f59e0b', '#3b82f6']; // Red, Green, Yellow, Blue
  const PLAYER_NAMES = ['Red', 'Green', 'Yellow', 'Blue'];
  const PLAYER_FILL_LIGHT = ['rgba(239,68,68,0.2)', 'rgba(16,185,129,0.2)', 'rgba(245,158,11,0.2)', 'rgba(59,130,246,0.2)'];

  // Home base top-left corners (in grid units)
  const HOME_ZONES = [
    { x: 0, y: 0 },   // Red (top-left)
    { x: 9, y: 0 },   // Green (top-right)
    { x: 0, y: 9 },   // Yellow (bottom-left)
    { x: 9, y: 9 }    // Blue (bottom-right)
  ];

  // Start positions on the main track (0-51)
  const START_POS = [0, 13, 26, 39]; // where each player enters the board
  // Safe squares (indices on main track)
  const SAFE_SQUARES = [0, 8, 13, 21, 26, 34, 39, 47]; // star positions

  // Main track positions (52 cells) - grid coordinates
  const MAIN_TRACK = [
    {x:6,y:1},{x:6,y:2},{x:6,y:3},{x:6,y:4},{x:6,y:5}, // Red exit path down
    {x:5,y:6},{x:4,y:6},{x:3,y:6},{x:2,y:6},{x:1,y:6},{x:0,y:6}, // left
    {x:0,y:7},{x:1,y:7}, // bottom of left
    {x:1,y:8},{x:2,y:8},{x:3,y:8},{x:4,y:8},{x:5,y:8}, // right along bottom of top
    {x:6,y:9},{x:6,y:10},{x:6,y:11},{x:6,y:12},{x:6,y:13},{x:6,y:14}, // down
    {x:7,y:14},{x:8,y:14}, // bottom right turn
    {x:8,y:13},{x:8,y:12},{x:8,y:11},{x:8,y:10},{x:8,y:9}, // up
    {x:9,y:8},{x:10,y:8},{x:11,y:8},{x:12,y:8},{x:13,y:8},{x:14,y:8}, // right
    {x:14,y:7},{x:13,y:7}, // top of right
    {x:13,y:6},{x:12,y:6},{x:11,y:6},{x:10,y:6},{x:9,y:6}, // left along top of bottom
    {x:8,y:5},{x:8,y:4},{x:8,y:3},{x:8,y:2},{x:8,y:1},{x:8,y:0}, // up
    {x:7,y:0},{x:6,y:0} // top left turn (loops to start)
  ];

  // Home stretch positions (6 cells each)
  const HOME_STRETCHES = [
    [{x:7,y:1},{x:7,y:2},{x:7,y:3},{x:7,y:4},{x:7,y:5},{x:7,y:6}], // Red → center
    [{x:1,y:7},{x:2,y:7},{x:3,y:7},{x:4,y:7},{x:5,y:7},{x:6,y:7}], // Green → center (NOTE: reusing, simplified)
    [{x:7,y:13},{x:7,y:12},{x:7,y:11},{x:7,y:10},{x:7,y:9},{x:7,y:8}], // Yellow
    [{x:13,y:7},{x:12,y:7},{x:11,y:7},{x:10,y:7},{x:9,y:7},{x:8,y:7}]  // Blue
  ];

  // Entry into home stretch happens at these main track positions
  const HOME_ENTRY = [50, 11, 24, 37]; // position BEFORE entering home stretch

  // DOM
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

  // State
  let playerCount = 2;
  let mode = 'demo';
  let difficulty = 'easy';
  let turn = 0;
  let gameActive = true;
  let rolling = false;
  let lastDice = 0;
  let waitingForPieceSelect = false;
  let movablePieces = [];

  // Each player has 4 tokens: state = 'home', 'board', 'finished'
  // boardPos = position on main track (0-51), or homePos (0-5) for home stretch
  let players = [];

  function initPlayers() {
    players = [];
    for (let p = 0; p < playerCount; p++) {
      const tokens = [];
      for (let t = 0; t < 4; t++) {
        tokens.push({ state: 'home', boardPos: -1, homeStretchPos: -1 });
      }
      players.push({ tokens, finished: 0, color: PLAYER_COLORS[p], name: PLAYER_NAMES[p] });
    }
  }

  // Socket
  const token_auth = AuthHelper.getToken();
  let socket;
  try { socket = io({ auth: { token: token_auth } }); } catch(e) { socket = null; }

  // ─── Drawing ───
  function drawBoard() {
    ctx.clearRect(0, 0, W, H);

    // Board background
    ctx.fillStyle = 'rgba(15,23,42,0.9)';
    ctx.fillRect(0, 0, W, H);

    // Home zones
    for (let p = 0; p < 4; p++) {
      const hz = HOME_ZONES[p];
      ctx.fillStyle = PLAYER_FILL_LIGHT[p];
      ctx.fillRect(hz.x * CS, hz.y * CS, 6 * CS, 6 * CS);
      ctx.strokeStyle = PLAYER_COLORS[p] + '66';
      ctx.lineWidth = 2;
      ctx.strokeRect(hz.x * CS, hz.y * CS, 6 * CS, 6 * CS);

      // Home base circles
      if (p < playerCount) {
        for (let t = 0; t < 4; t++) {
          const px = hz.x + 1.5 + (t % 2) * 3;
          const py = hz.y + 1.5 + Math.floor(t / 2) * 3;
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.arc(px * CS, py * CS, CS * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Center triangle (home)
    ctx.fillStyle = 'rgba(99,102,241,0.1)';
    ctx.fillRect(6 * CS, 6 * CS, 3 * CS, 3 * CS);

    // Draw triangles pointing to center for each color
    const centerX = 7.5 * CS, centerY = 7.5 * CS;
    const triColors = PLAYER_COLORS;
    const triPoints = [
      [[6,6],[9,6],[7.5,7.5]], // top
      [[6,6],[6,9],[7.5,7.5]], // left
      [[6,9],[9,9],[7.5,7.5]], // bottom
      [[9,6],[9,9],[7.5,7.5]]  // right
    ];

    triPoints.forEach((pts, i) => {
      ctx.fillStyle = triColors[i] + '40';
      ctx.beginPath();
      ctx.moveTo(pts[0][0]*CS, pts[0][1]*CS);
      ctx.lineTo(pts[1][0]*CS, pts[1][1]*CS);
      ctx.lineTo(pts[2][0]*CS, pts[2][1]*CS);
      ctx.closePath();
      ctx.fill();
    });

    // Draw main track cells
    MAIN_TRACK.forEach((cell, i) => {
      const x = cell.x * CS, y = cell.y * CS;
      ctx.fillStyle = 'rgba(255,255,255,0.04)';

      // Color start cells
      for (let p = 0; p < 4; p++) {
        if (i === START_POS[p]) ctx.fillStyle = PLAYER_COLORS[p] + '44';
      }

      if (SAFE_SQUARES.includes(i)) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
      }

      ctx.fillRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x + 0.5, y + 0.5, CS - 1, CS - 1);

      // Star on safe squares
      if (SAFE_SQUARES.includes(i)) {
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.font = `${CS * 0.5}px serif`;
        ctx.textAlign = 'center';
        ctx.fillText('★', x + CS/2, y + CS * 0.65);
      }
    });

    // Home stretch cells
    HOME_STRETCHES.forEach((stretch, p) => {
      stretch.forEach((cell) => {
        const x = cell.x * CS, y = cell.y * CS;
        ctx.fillStyle = PLAYER_COLORS[p] + '22';
        ctx.fillRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
        ctx.strokeStyle = PLAYER_COLORS[p] + '44';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
      });
    });

    // Draw tokens
    for (let p = 0; p < playerCount; p++) {
      players[p].tokens.forEach((tok, tIdx) => {
        let cx, cy;
        if (tok.state === 'home') {
          const hz = HOME_ZONES[p];
          cx = (hz.x + 1.5 + (tIdx % 2) * 3) * CS;
          cy = (hz.y + 1.5 + Math.floor(tIdx / 2) * 3) * CS;
        } else if (tok.state === 'board') {
          const cell = MAIN_TRACK[tok.boardPos];
          cx = cell.x * CS + CS/2;
          cy = cell.y * CS + CS/2;
        } else if (tok.state === 'homestretch') {
          const cell = HOME_STRETCHES[p][tok.homeStretchPos];
          cx = cell.x * CS + CS/2;
          cy = cell.y * CS + CS/2;
        } else if (tok.state === 'finished') {
          cx = 7.5 * CS;
          cy = 7.5 * CS;
          // Offset to avoid overlap
          cx += (tIdx - 1.5) * 8;
          cy += (p - 1) * 8;
        }

        if (cx === undefined) return;

        // Highlight movable pieces
        const isMovable = waitingForPieceSelect && turn === p && movablePieces.includes(tIdx);

        // Glow
        if (isMovable) {
          ctx.shadowColor = 'white';
          ctx.shadowBlur = 15;
        } else {
          ctx.shadowColor = PLAYER_COLORS[p];
          ctx.shadowBlur = 6;
        }

        ctx.fillStyle = PLAYER_COLORS[p];
        ctx.beginPath();
        ctx.arc(cx, cy, CS * 0.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;

        // Inner circle
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(cx, cy, CS * 0.15, 0, Math.PI * 2);
        ctx.fill();

        // Pulse ring for movable
        if (isMovable) {
          ctx.strokeStyle = 'white';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, CS * 0.45, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    }
  }

  // ─── Track position conversion ───
  function getAbsoluteTrackPos(player, relativeSteps) {
    return (START_POS[player] + relativeSteps) % 52;
  }

  // ─── Game Logic ───
  function rollDice() { return 1 + Math.floor(Math.random() * 6); }

  function getMovableTokens(player, dice) {
    const movable = [];
    players[player].tokens.forEach((tok, idx) => {
      if (tok.state === 'finished') return;

      if (tok.state === 'home') {
        if (dice === 6) movable.push(idx);
        return;
      }

      if (tok.state === 'homestretch') {
        const newHomePos = tok.homeStretchPos + dice;
        if (newHomePos === 5) movable.push(idx); // exact to finish
        if (newHomePos < 5) movable.push(idx); // move within home stretch
        return;
      }

      if (tok.state === 'board') {
        // Check if entering home stretch
        const stepsOnTrack = tok.boardPos >= START_POS[player]
          ? tok.boardPos - START_POS[player]
          : (52 - START_POS[player]) + tok.boardPos;

        const newSteps = stepsOnTrack + dice;

        if (newSteps > 51 + 6) return; // can't move that far

        if (stepsOnTrack <= 50 && newSteps > 50) {
          // Entering home stretch
          const homeSteps = newSteps - 51;
          if (homeSteps <= 5) movable.push(idx);
          return;
        }

        movable.push(idx);
      }
    });
    return movable;
  }

  function moveToken(player, tokenIdx, dice) {
    const tok = players[player].tokens[tokenIdx];
    let extraTurn = false;

    if (tok.state === 'home' && dice === 6) {
      tok.state = 'board';
      tok.boardPos = START_POS[player];
      extraTurn = true;
      SoundManager.play('move');

      // Check for kill at start
      extraTurn = checkKill(player, tok.boardPos) || extraTurn;
    } else if (tok.state === 'board') {
      const stepsOnTrack = tok.boardPos >= START_POS[player]
        ? tok.boardPos - START_POS[player]
        : (52 - START_POS[player]) + tok.boardPos;

      const newSteps = stepsOnTrack + dice;

      if (newSteps > 50) {
        // Enter home stretch
        const homeSteps = newSteps - 51;
        tok.state = 'homestretch';
        tok.homeStretchPos = homeSteps;
        tok.boardPos = -1;
        SoundManager.play('ladder');

        if (homeSteps === 5) {
          tok.state = 'finished';
          players[player].finished++;
          SoundManager.play('coin');
          if (players[player].finished === 4) {
            endGame(player);
            return;
          }
        }
      } else {
        tok.boardPos = (START_POS[player] + newSteps) % 52;
        SoundManager.play('move');
        extraTurn = checkKill(player, tok.boardPos) || (dice === 6);
      }
    } else if (tok.state === 'homestretch') {
      tok.homeStretchPos += dice;
      SoundManager.play('move');

      if (tok.homeStretchPos === 5) {
        tok.state = 'finished';
        players[player].finished++;
        SoundManager.play('coin');
        if (players[player].finished === 4) {
          endGame(player);
          return;
        }
      }
    }

    drawBoard();
    updateTokenStatus();

    if (extraTurn && gameActive) {
      statusText.textContent = `${players[player].name} gets an extra turn!`;
      if (mode === 'ai' && player !== 0) {
        setTimeout(() => aiTurn(), getAIDelay());
      }
    } else {
      nextTurn();
    }
  }

  function checkKill(player, pos) {
    if (SAFE_SQUARES.includes(pos)) return false;

    let killed = false;
    for (let p = 0; p < playerCount; p++) {
      if (p === player) continue;
      players[p].tokens.forEach(tok => {
        if (tok.state === 'board' && tok.boardPos === pos) {
          tok.state = 'home';
          tok.boardPos = -1;
          killed = true;
          SoundManager.play('kill');
          statusText.textContent += ` 💥 Killed ${PLAYER_NAMES[p]}'s token!`;
        }
      });
    }
    return killed;
  }

  function endGame(winner) {
    gameActive = false;
    winText.textContent = `🎉 ${players[winner].name} Wins!`;
    winSubtext.textContent = `All 4 tokens reached home!`;
    SoundManager.play('win');
    showConfetti(60);
    setTimeout(() => winOverlay.classList.add('active'), 500);
  }

  function nextTurn() {
    do {
      turn = (turn + 1) % playerCount;
    } while (players[turn].finished === 4 && gameActive);

    updatePlayerBarHighlight();
    statusText.textContent = `${players[turn].name}'s turn — roll the dice!`;

    if (mode === 'ai' && turn !== 0 && gameActive) {
      setTimeout(() => aiTurn(), getAIDelay());
    }
  }

  function getAIDelay() {
    return difficulty === 'easy' ? 1200 : difficulty === 'medium' ? 800 : 400;
  }

  // ─── AI ───
  function aiTurn() {
    if (!gameActive) return;
    const dice = rollDice();
    diceVal.textContent = dice;
    lastDice = dice;
    diceBtn.classList.add('rolling');
    SoundManager.play('dice');

    setTimeout(() => {
      diceBtn.classList.remove('rolling');
      const movable = getMovableTokens(turn, dice);

      if (movable.length === 0) {
        statusText.textContent = `${players[turn].name} rolled ${dice} — no moves!`;
        nextTurn();
        return;
      }

      // AI strategy based on difficulty
      let chosen;
      if (difficulty === 'easy') {
        chosen = movable[Math.floor(Math.random() * movable.length)];
      } else {
        // Medium/Hard: prioritize kills > entering board > advancing furthest
        chosen = pickAIToken(turn, dice, movable);
      }

      statusText.textContent = `${players[turn].name} rolled ${dice}`;
      moveToken(turn, chosen, dice);
    }, 500);
  }

  function pickAIToken(player, dice, movable) {
    // Check for kills
    for (const idx of movable) {
      const tok = players[player].tokens[idx];
      if (tok.state === 'home' && dice === 6) {
        // Check if start pos has enemy
        for (let p = 0; p < playerCount; p++) {
          if (p === player) continue;
          if (players[p].tokens.some(t => t.state === 'board' && t.boardPos === START_POS[player] && !SAFE_SQUARES.includes(t.boardPos))) {
            return idx;
          }
        }
      }
      if (tok.state === 'board') {
        const stepsOnTrack = tok.boardPos >= START_POS[player]
          ? tok.boardPos - START_POS[player]
          : (52 - START_POS[player]) + tok.boardPos;
        const newSteps = stepsOnTrack + dice;
        if (newSteps <= 50) {
          const newPos = (START_POS[player] + newSteps) % 52;
          // Check if enemy at newPos
          for (let p = 0; p < playerCount; p++) {
            if (p === player) continue;
            if (players[p].tokens.some(t => t.state === 'board' && t.boardPos === newPos && !SAFE_SQUARES.includes(newPos))) {
              return idx;
            }
          }
        }
      }
    }

    // Prioritize entering board
    if (dice === 6) {
      const homeToken = movable.find(idx => players[player].tokens[idx].state === 'home');
      if (homeToken !== undefined) return homeToken;
    }

    // Hard: pick the most advanced token
    if (difficulty === 'hard') {
      let bestIdx = movable[0], bestSteps = -1;
      for (const idx of movable) {
        const tok = players[player].tokens[idx];
        let steps = 0;
        if (tok.state === 'board') {
          steps = tok.boardPos >= START_POS[player]
            ? tok.boardPos - START_POS[player]
            : (52 - START_POS[player]) + tok.boardPos;
        } else if (tok.state === 'homestretch') {
          steps = 51 + tok.homeStretchPos;
        }
        if (steps > bestSteps) { bestSteps = steps; bestIdx = idx; }
      }
      return bestIdx;
    }

    return movable[Math.floor(Math.random() * movable.length)];
  }

  // ─── Canvas Click for piece selection ───
  canvas.addEventListener('click', (e) => {
    if (!waitingForPieceSelect || !gameActive) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const player = turn;
    for (const tIdx of movablePieces) {
      const tok = players[player].tokens[tIdx];
      let cx, cy;

      if (tok.state === 'home') {
        const hz = HOME_ZONES[player];
        cx = (hz.x + 1.5 + (tIdx % 2) * 3) * CS;
        cy = (hz.y + 1.5 + Math.floor(tIdx / 2) * 3) * CS;
      } else if (tok.state === 'board') {
        const cell = MAIN_TRACK[tok.boardPos];
        cx = cell.x * CS + CS/2;
        cy = cell.y * CS + CS/2;
      } else if (tok.state === 'homestretch') {
        const cell = HOME_STRETCHES[player][tok.homeStretchPos];
        cx = cell.x * CS + CS/2;
        cy = cell.y * CS + CS/2;
      }

      if (cx === undefined) continue;
      const dist = Math.sqrt((mx - cx) ** 2 + (my - cy) ** 2);
      if (dist < CS * 0.5) {
        waitingForPieceSelect = false;
        movablePieces = [];
        moveToken(player, tIdx, lastDice);
        return;
      }
    }
  });

  // ─── Dice Click ───
  diceBtn.addEventListener('click', () => {
    if (!gameActive || rolling || waitingForPieceSelect) return;
    if (mode === 'ai' && turn !== 0) return;

    SoundManager.play('dice');
    rolling = true;
    diceBtn.classList.add('rolling');

    setTimeout(() => {
      rolling = false;
      diceBtn.classList.remove('rolling');
      const dice = rollDice();
      lastDice = dice;
      diceVal.textContent = dice;

      const movable = getMovableTokens(turn, dice);
      statusText.textContent = `${players[turn].name} rolled ${dice}`;

      if (movable.length === 0) {
        statusText.textContent += ' — no moves available!';
        if (dice !== 6) nextTurn();
        else {
          statusText.textContent += ' (6 rolled but no tokens can move)';
          nextTurn();
        }
        return;
      }

      if (movable.length === 1) {
        moveToken(turn, movable[0], dice);
        return;
      }

      // Multiple options - wait for selection
      waitingForPieceSelect = true;
      movablePieces = movable;
      statusText.textContent += ' — click a highlighted token to move';
      drawBoard();
    }, 500);
  });

  // ─── UI ───
  function buildPlayerBar() {
    playerBar.innerHTML = '';
    for (let p = 0; p < playerCount; p++) {
      const div = document.createElement('div');
      div.className = 'player-info';
      div.id = `pInfo${p}`;
      div.innerHTML = `
        <div class="player-avatar" style="background:${PLAYER_COLORS[p]};">${PLAYER_NAMES[p][0]}</div>
        <div>
          <div class="player-name">${mode === 'ai' && p === 0 ? 'You' : (mode === 'ai' && p === 1 ? `AI (${difficulty})` : PLAYER_NAMES[p])}</div>
          <div class="text-xs text-muted">${players[p].finished}/4 home</div>
        </div>
      `;
      playerBar.appendChild(div);
    }
    updatePlayerBarHighlight();
  }

  function updatePlayerBarHighlight() {
    for (let p = 0; p < playerCount; p++) {
      const el = document.getElementById(`pInfo${p}`);
      if (el) el.classList.toggle('active', p === turn && gameActive);
    }
  }

  function updateTokenStatus() {
    const el = document.getElementById('tokenStatus');
    el.innerHTML = '';
    for (let p = 0; p < playerCount; p++) {
      const homeCount = players[p].tokens.filter(t => t.state === 'home').length;
      const boardCount = players[p].tokens.filter(t => t.state === 'board' || t.state === 'homestretch').length;
      const doneCount = players[p].finished;
      el.innerHTML += `<div class="text-xs" style="color:${PLAYER_COLORS[p]};padding:4px 0;">${PLAYER_NAMES[p]}: 🏠${homeCount} 🎯${boardCount} ✅${doneCount}</div>`;
    }
  }

  // ─── Reset ───
  function resetGame() {
    playerCount = parseInt(playerCountSelect.value);
    // For AI mode, always 2 players
    if (mode === 'ai') { playerCount = 2; playerCountSelect.value = '2'; }

    turn = 0;
    gameActive = true;
    rolling = false;
    lastDice = 0;
    waitingForPieceSelect = false;
    movablePieces = [];
    diceVal.textContent = '-';
    winOverlay.classList.remove('active');

    initPlayers();
    buildPlayerBar();
    updateTokenStatus();
    drawBoard();
    SoundManager.play('newgame');
    statusText.textContent = `${players[0].name}'s turn — roll the dice!`;
  }

  function updateModeUI() {
    const isAI = mode === 'ai';
    const isOnline = mode === 'online';
    difficultyGroup.style.display = isAI ? 'flex' : 'none';
    onlinePanel.classList.toggle('hidden', !isOnline);
    playerCountSelect.disabled = isAI;
    if (isAI) playerCountSelect.value = '2';
  }

  // ─── Events ───
  gameModeSelect.addEventListener('change', () => { mode = gameModeSelect.value; updateModeUI(); resetGame(); });
  playerCountSelect.addEventListener('change', () => { if (mode !== 'ai') resetGame(); });

  document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      difficulty = btn.dataset.diff;
      resetGame();
    });
  });

  boardThemeSelect.addEventListener('change', () => {
    const theme = boardThemeSelect.value;
    BoardThemeManager.THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
    boardContainer.classList.add(`board-${theme}`);
  });

  document.getElementById('soundBtn').addEventListener('click', () => {
    const m = !SoundManager.isMuted();
    SoundManager.setMuted(m);
    document.getElementById('soundBtn').textContent = m ? '🔇' : '🔊';
  });

  document.getElementById('fullscreenBtn').addEventListener('click', () => FullScreenHelper.toggle(boardContainer));
  document.getElementById('settingsGameBtn').addEventListener('click', () => SettingsModal.open());
  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('playAgainBtn').addEventListener('click', resetGame);

  // ─── Online (placeholder) ───
  document.getElementById('createBtn')?.addEventListener('click', () => {
    if (!socket) { Toast.error('Socket not available'); return; }
    socket.emit('ludo:createRoom', { entryFee: Number(document.getElementById('entryFee').value || 0) }, (res) => {
      if (res?.ok) Toast.success('Room created!');
      else Toast.error(res?.message || 'Failed');
    });
  });

  document.getElementById('joinBtn')?.addEventListener('click', () => {
    if (!socket) return;
    socket.emit('ludo:joinRoom', { roomCode: document.getElementById('roomCode').value.trim().toUpperCase() }, (res) => {
      if (res?.ok) Toast.success('Joined!');
      else Toast.error(res?.message || 'Failed');
    });
  });

  // ─── Init ───
  const savedTheme = localStorage.getItem('ghBoardTheme') || 'classic';
  boardThemeSelect.value = savedTheme;
  BoardThemeManager.THEMES.forEach(t => boardContainer.classList.remove(`board-${t}`));
  boardContainer.classList.add(`board-${savedTheme}`);

  initPlayers();
  buildPlayerBar();
  updateTokenStatus();
  drawBoard();
  statusText.textContent = `${players[0].name}'s turn — roll the dice!`;

})();
