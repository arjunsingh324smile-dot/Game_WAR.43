/* =========================================================
   CHESS — Full Game Engine with Promotion, History, HUD
   by UPENDRA LABS
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize sound manager
  SoundManager.init();
  SoundManager.autoStartBgMusic();
  
  const boardEl = document.getElementById('chessboard');
  const startBtn = document.getElementById('start-btn');
  const endBtn = document.getElementById('end-btn');
  const winModal = document.getElementById('win-modal');
  
  // Sound toggle button handler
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

  let showMoves = true;
  let gameActive = false;
  let isPaused = false;
  let playerColor = 'white';
  let aiMode = 'medium';
  let currentTurn = 'white';
  let selectedSquare = null;
  let validMovesForSelected = [];

  let timerWhite = 600;
  let timerBlack = 600;
  let timerInterval = null;
  let gameHistory = JSON.parse(localStorage.getItem('chessHistory')) || [];

  // Castling + en passant state
  let castling = { whiteKing: true, whiteQueenRook: true, whiteKingRook: true, blackKing: true, blackQueenRook: true, blackKingRook: true };
  let enPassantTarget = null; // { r, c }

  const pieces = { 'r':'♜','n':'♞','b':'♝','q':'♛','k':'♚','p':'♟','R':'♖','N':'♘','B':'♗','Q':'♕','K':'♔','P':'♙' };

  const initialBoard = [
    ['r','n','b','q','k','b','n','r'],
    ['p','p','p','p','p','p','p','p'],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['P','P','P','P','P','P','P','P'],
    ['R','N','B','Q','K','B','N','R']
  ];
  let board = JSON.parse(JSON.stringify(initialBoard));

  function getOpponentText() {
    const s = document.getElementById('opponent-select');
    return s.options[s.selectedIndex].text;
  }

  function getSideNames() {
    if (aiMode === 'local') return { white: 'Player White', black: 'Player Black' };
    return playerColor === 'white' ? { white: 'You', black: getOpponentText() } : { white: getOpponentText(), black: 'You' };
  }

  function initGame() {
    board = JSON.parse(JSON.stringify(initialBoard));
    currentTurn = 'white';
    selectedSquare = null;
    validMovesForSelected = [];
    gameActive = true;
    isPaused = false;
    winModal.classList.add('hidden');
    castling = { whiteKing: true, whiteQueenRook: true, whiteKingRook: true, blackKing: true, blackQueenRook: true, blackKingRook: true };
    enPassantTarget = null;

    playerColor = document.getElementById('color-select').value;
    aiMode = document.getElementById('opponent-select').value;

    const toggle = document.getElementById('show-moves-toggle');
    showMoves = toggle ? toggle.checked : true;

    document.getElementById('opponent-name').innerText = getOpponentText();
    startBtn.classList.add('hidden');
    endBtn.classList.remove('hidden');

    const tVal = document.getElementById('time-select').value;
    timerWhite = timerBlack = tVal === 'unlimited' ? Infinity : parseInt(tVal, 10) * 60;
    clearInterval(timerInterval);
    timerInterval = setInterval(updateTimers, 1000);

    renderBoard();
    updateFsHUD();
    if (aiMode !== 'local' && playerColor === 'black') setTimeout(makeAIMove, 500);
  }

  function renderBoard() {
    boardEl.innerHTML = '';
    const isFlipped = playerColor === 'black';

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const vR = isFlipped ? 7 - r : r;
        const vC = isFlipped ? 7 - c : c;

        const sq = document.createElement('div');
        sq.className = `square ${(vR + vC) % 2 === 0 ? 'light' : 'dark'}`;

        const piece = board[vR][vC];
        if (piece) {
          const pSpan = document.createElement('span');
          pSpan.innerText = pieces[piece];
          pSpan.className = `piece ${isWhite(piece) ? 'white' : 'black'}`;
          sq.appendChild(pSpan);
        }

        if (selectedSquare && selectedSquare.r === vR && selectedSquare.c === vC) sq.classList.add('selected');

        const isTarget = validMovesForSelected.some(m => m.r === vR && m.c === vC);
        if (isTarget && showMoves) {
          sq.classList.add('valid-move');
          if (piece) sq.classList.add('has-piece');
        }

        sq.addEventListener('click', () => handleSquareClick(vR, vC));
        boardEl.appendChild(sq);
      }
    }
    updateTimerDisplay();
    updateFsHUD();
  }

  function handleSquareClick(r, c) {
    if (!gameActive || isPaused || (aiMode !== 'local' && currentTurn !== playerColor)) return;

    const piece = board[r][c];
    const isOwnPiece = piece && (currentTurn === 'white' ? isWhite(piece) : isBlack(piece));

    if (selectedSquare && validMovesForSelected.some(m => m.r === r && m.c === c)) {
      executeMove(selectedSquare.r, selectedSquare.c, r, c);
      return;
    }

    if (isOwnPiece) {
      selectedSquare = { r, c };
      validMovesForSelected = getLegalMoves(r, c, board, currentTurn);
    } else {
      selectedSquare = null;
      validMovesForSelected = [];
    }
    renderBoard();
  }

  function executeMove(fromR, fromC, toR, toC) {
    const piece = board[fromR][fromC];
    const target = board[toR][toC];
    const type = piece.toLowerCase();

    // En passant capture
    if (type === 'p' && enPassantTarget && toR === enPassantTarget.r && toC === enPassantTarget.c) {
      board[fromR][toC] = ''; // remove captured pawn
    }

    // Update en passant target
    enPassantTarget = null;
    if (type === 'p' && Math.abs(toR - fromR) === 2) {
      enPassantTarget = { r: (fromR + toR) / 2, c: fromC };
    }

    // Castling move
    if (type === 'k' && Math.abs(toC - fromC) === 2) {
      if (toC === 6) { board[fromR][5] = board[fromR][7]; board[fromR][7] = ''; } // king-side
      if (toC === 2) { board[fromR][3] = board[fromR][0]; board[fromR][0] = ''; } // queen-side
    }

    // Update castling rights
    if (type === 'k') {
      if (currentTurn === 'white') { castling.whiteKing = false; castling.whiteQueenRook = false; castling.whiteKingRook = false; }
      else { castling.blackKing = false; castling.blackQueenRook = false; castling.blackKingRook = false; }
    }
    if (type === 'r') {
      if (fromR === 7 && fromC === 0) castling.whiteQueenRook = false;
      if (fromR === 7 && fromC === 7) castling.whiteKingRook = false;
      if (fromR === 0 && fromC === 0) castling.blackQueenRook = false;
      if (fromR === 0 && fromC === 7) castling.blackKingRook = false;
    }

    board[toR][toC] = piece;
    board[fromR][fromC] = '';
    selectedSquare = null;
    validMovesForSelected = [];

    // Pawn promotion
    if (type === 'p' && (toR === 0 || toR === 7)) {
      if (aiMode !== 'local' && currentTurn !== playerColor) {
        // AI auto-promotes to queen
        board[toR][toC] = currentTurn === 'white' ? 'Q' : 'q';
        finishMove(target);
      } else {
        showPromotionUI(toR, toC, currentTurn, target);
        return;
      }
    } else {
      finishMove(target);
    }
  }

  function showPromotionUI(r, c, color, capturedPiece) {
    const modal = document.getElementById('promotion-modal');
    const choices = document.getElementById('promo-choices');
    modal.style.display = 'flex';

    const promoPieces = color === 'white' ? ['Q','R','B','N'] : ['q','r','b','n'];
    choices.innerHTML = promoPieces.map(p => `<span class="piece ${color}" style="cursor:pointer;padding:8px" data-p="${p}">${pieces[p]}</span>`).join('');

    choices.querySelectorAll('span').forEach(span => {
      span.addEventListener('click', () => {
        board[r][c] = span.dataset.p;
        modal.style.display = 'none';
        finishMove(capturedPiece);
      });
    });
  }

  function finishMove(capturedPiece) {
    const sideNames = getSideNames();

    // Check if king was captured (simplified win condition)
    if (capturedPiece === 'k') return triggerEndGame({ side: 'white', message: `🎉 ${sideNames.white} wins by king capture!` });
    if (capturedPiece === 'K') return triggerEndGame({ side: 'black', message: `🎉 ${sideNames.black} wins by king capture!` });

    currentTurn = currentTurn === 'white' ? 'black' : 'white';

    // Check for checkmate/stalemate
    const allMoves = getAllMoves(currentTurn);
    if (allMoves.length === 0) {
      const inCheck = isKingInCheck(board, currentTurn);
      if (inCheck) {
        const winner = currentTurn === 'white' ? 'black' : 'white';
        const winnerName = winner === 'white' ? sideNames.white : sideNames.black;
        return triggerEndGame({ side: winner, message: `🎉 Checkmate! ${winnerName} wins!` });
      } else {
        return triggerEndGame({ message: '🤝 Stalemate — Draw!' });
      }
    }

    renderBoard();

    if (gameActive && !isPaused && aiMode !== 'local' && currentTurn !== playerColor) {
      setTimeout(makeAIMove, 600);
    }
  }

  function getAllMoves(color) {
    const allMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((color === 'white' && isWhite(board[r][c])) || (color === 'black' && isBlack(board[r][c]))) {
          getLegalMoves(r, c, board, color).forEach(m => allMoves.push({ from: { r, c }, to: m }));
        }
      }
    }
    return allMoves;
  }

  function isWhite(p) { return p && p === p.toUpperCase() && p !== ''; }
  function isBlack(p) { return p && p === p.toLowerCase() && p !== ''; }
  function isEnemy(p, color) { return color === 'white' ? isBlack(p) : isWhite(p); }

  function getLegalMoves(r, c, brd, turn) {
    return getPseudoMoves(r, c, brd, turn).filter(move => {
      const tBrd = brd.map(row => [...row]);
      tBrd[move.r][move.c] = tBrd[r][c];
      tBrd[r][c] = '';
      return !isKingInCheck(tBrd, turn);
    });
  }

  function getPseudoMoves(r, c, brd, turn) {
    const p = brd[r][c];
    const type = p.toLowerCase();
    const moves = [];
    const dirs = { r: [[0,1],[0,-1],[1,0],[-1,0]], b: [[1,1],[1,-1],[-1,1],[-1,-1]], q: [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]] };

    if (['r','b','q'].includes(type)) {
      for (const d of dirs[type]) {
        let nr = r + d[0], nc = c + d[1];
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          if (brd[nr][nc] === '') moves.push({ r: nr, c: nc });
          else { if (isEnemy(brd[nr][nc], turn)) moves.push({ r: nr, c: nc }); break; }
          nr += d[0]; nc += d[1];
        }
      }
    }
    if (type === 'n') {
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(j => {
        const nr = r + j[0], nc = c + j[1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && (!brd[nr][nc] || isEnemy(brd[nr][nc], turn))) moves.push({ r: nr, c: nc });
      });
    }
    if (type === 'k') {
      dirs.q.forEach(d => {
        const nr = r + d[0], nc = c + d[1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && (!brd[nr][nc] || isEnemy(brd[nr][nc], turn))) moves.push({ r: nr, c: nc });
      });
      // Castling
      if (turn === 'white' && r === 7 && c === 4 && castling.whiteKing) {
        if (castling.whiteKingRook && brd[7][5] === '' && brd[7][6] === '' && brd[7][7] === 'R' && !isKingInCheck(brd, 'white')) {
          const t1 = brd.map(x => [...x]); t1[7][5] = 'K'; t1[7][4] = '';
          if (!isKingInCheck(t1, 'white')) moves.push({ r: 7, c: 6 });
        }
        if (castling.whiteQueenRook && brd[7][3] === '' && brd[7][2] === '' && brd[7][1] === '' && brd[7][0] === 'R' && !isKingInCheck(brd, 'white')) {
          const t1 = brd.map(x => [...x]); t1[7][3] = 'K'; t1[7][4] = '';
          if (!isKingInCheck(t1, 'white')) moves.push({ r: 7, c: 2 });
        }
      }
      if (turn === 'black' && r === 0 && c === 4 && castling.blackKing) {
        if (castling.blackKingRook && brd[0][5] === '' && brd[0][6] === '' && brd[0][7] === 'r' && !isKingInCheck(brd, 'black')) {
          const t1 = brd.map(x => [...x]); t1[0][5] = 'k'; t1[0][4] = '';
          if (!isKingInCheck(t1, 'black')) moves.push({ r: 0, c: 6 });
        }
        if (castling.blackQueenRook && brd[0][3] === '' && brd[0][2] === '' && brd[0][1] === '' && brd[0][0] === 'r' && !isKingInCheck(brd, 'black')) {
          const t1 = brd.map(x => [...x]); t1[0][3] = 'k'; t1[0][4] = '';
          if (!isKingInCheck(t1, 'black')) moves.push({ r: 0, c: 2 });
        }
      }
    }
    if (type === 'p') {
      const dir = turn === 'white' ? -1 : 1;
      const startRow = turn === 'white' ? 6 : 1;
      if (brd[r + dir] && brd[r + dir][c] === '') {
        moves.push({ r: r + dir, c });
        if (r === startRow && brd[r + 2 * dir][c] === '') moves.push({ r: r + 2 * dir, c });
      }
      if (brd[r + dir] && brd[r + dir][c - 1] && isEnemy(brd[r + dir][c - 1], turn)) moves.push({ r: r + dir, c: c - 1 });
      if (brd[r + dir] && brd[r + dir][c + 1] && isEnemy(brd[r + dir][c + 1], turn)) moves.push({ r: r + dir, c: c + 1 });
      // En passant
      if (enPassantTarget) {
        if (r + dir === enPassantTarget.r && (c - 1 === enPassantTarget.c || c + 1 === enPassantTarget.c)) {
          moves.push({ r: enPassantTarget.r, c: enPassantTarget.c });
        }
      }
    }
    return moves;
  }

  function isKingInCheck(tBrd, color) {
    const kChar = color === 'white' ? 'K' : 'k';
    let kr = -1, kc = -1;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (tBrd[r][c] === kChar) { kr = r; kc = c; }
    if (kr === -1) return true; // king missing = in check essentially
    const opp = color === 'white' ? 'black' : 'white';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((opp === 'white' && isWhite(tBrd[r][c])) || (opp === 'black' && isBlack(tBrd[r][c]))) {
          if (getPseudoMoves(r, c, tBrd, opp).some(m => m.r === kr && m.c === kc)) return true;
        }
      }
    }
    return false;
  }

  function makeAIMove() {
    if (!gameActive || isPaused) return;
    const allMoves = getAllMoves(currentTurn);

    if (allMoves.length === 0) {
      const sideNames = getSideNames();
      const winner = currentTurn === 'white' ? 'black' : 'white';
      const name = winner === 'white' ? sideNames.white : sideNames.black;
      return triggerEndGame({ side: winner, message: `🎉 ${name} wins!` });
    }

    const vals = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 900 };
    let bestScore = -Infinity, bestMoves = [];
    allMoves.forEach(m => {
      let score = board[m.to.r][m.to.c] ? (vals[board[m.to.r][m.to.c].toLowerCase()] || 0) : 0;
      // Bonus for center control
      if ((m.to.r === 3 || m.to.r === 4) && (m.to.c === 3 || m.to.c === 4)) score += 3;
      if (score > bestScore) { bestScore = score; bestMoves = [m]; }
      else if (score === bestScore) bestMoves.push(m);
    });

    const randMove = allMoves[Math.floor(Math.random() * allMoves.length)];
    const bestMove = bestMoves[Math.floor(Math.random() * bestMoves.length)];
    const chance = Math.random();
    let chosen;

    if (aiMode === 'basic') chosen = randMove;
    else if (aiMode === 'friendly') chosen = chance < 0.25 ? bestMove : randMove;
    else if (aiMode === 'medium') chosen = chance < 0.55 ? bestMove : randMove;
    else chosen = chance < 0.85 ? bestMove : randMove; // hard

    executeMove(chosen.from.r, chosen.from.c, chosen.to.r, chosen.to.c);
  }

  function updateTimers() {
    if (!gameActive || isPaused || timerWhite === Infinity) return;
    if (currentTurn === 'white') timerWhite -= 1;
    else timerBlack -= 1;
    updateTimerDisplay();
    const sideNames = getSideNames();
    if (timerWhite <= 0) triggerEndGame({ side: 'black', message: `⏱ ${sideNames.black} wins on time!` });
    if (timerBlack <= 0) triggerEndGame({ side: 'white', message: `⏱ ${sideNames.white} wins on time!` });
  }

  function updateTimerDisplay() {
    const isFlipped = playerColor === 'black';
    document.getElementById('timer-bottom').innerText = formatTime(isFlipped ? timerBlack : timerWhite);
    document.getElementById('timer-top').innerText = formatTime(isFlipped ? timerWhite : timerBlack);
  }

  function formatTime(sec) { if (sec === Infinity) return '∞'; const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${s < 10 ? '0' : ''}${s}`; }

  function updateFsHUD() {
    const sn = getSideNames();
    const el1 = document.getElementById('fsWhite');
    const el2 = document.getElementById('fsBlack');
    const el3 = document.getElementById('fsChessTurn');
    if (el1) el1.textContent = '♔ ' + sn.white;
    if (el2) el2.textContent = '♚ ' + sn.black;
    if (el3) {
      if (!gameActive) el3.textContent = 'Game Over';
      else el3.textContent = currentTurn === 'white' ? `${sn.white}'s turn` : `${sn.black}'s turn`;
    }
  }

  function triggerEndGame(outcome) {
    gameActive = false;
    isPaused = false;
    clearInterval(timerInterval);

    let message = outcome.message || 'Game over';
    document.getElementById('win-message').innerText = message;
    winModal.classList.remove('hidden');
    winModal.style.display = 'flex';
    startBtn.classList.remove('hidden');
    endBtn.classList.add('hidden');

    if (typeof Toast !== 'undefined') Toast.success(message);
    if (typeof SoundManager !== 'undefined') {
      SoundManager.play('winninggame');
      if (message.includes('wins') || message.includes('Win')) {
        SoundManager.notifyWinningGame('Player', 'wins Chess! 🏆');
        
              // Play winnigmatch.wav with controlled volume
              const winAudio = new Audio('/assets/winnigmatch.wav');
              winAudio.volume = Math.min(SoundManager.getVolume() * 0.6, 1);
              winAudio.play().catch(() => {});
        
              // Update match if in match mode
              if (typeof MatchManager !== 'undefined' && MatchManager.isActive()) {
                const winner = outcome.side === 'white' ? 'player1' : 'player2';
                MatchManager.recordGameResult(winner);
              }
      }
    }
    if (typeof showConfetti !== 'undefined') showConfetti(40);

    saveGameToHistory(message);
    updateFsHUD();
  }

  function saveGameToHistory(resultText) {
    const tc = document.getElementById('time-select').value;
    gameHistory.push({
      date: new Date().toLocaleString(),
      opponent: getOpponentText(),
      result: resultText,
      playerColor,
      timeControl: tc === 'unlimited' ? 'Unlimited' : `${tc} min`
    });
    if (gameHistory.length > 20) gameHistory.shift();
    localStorage.setItem('chessHistory', JSON.stringify(gameHistory));
    displayGameHistory();
  }

  function displayGameHistory() {
    const div = document.getElementById('game-history');
    if (!div) return;
    if (gameHistory.length === 0) { div.innerHTML = '<p class="text-muted text-xs">No games yet</p>'; return; }
    div.innerHTML = gameHistory.slice().reverse().map(g => `
      <div class="history-entry">
        <div>
          <span class="history-result ${g.result.includes('wins') ? 'win' : 'draw'}">${g.result.includes('wins') ? '🏆' : '🤝'} ${g.result.substring(0, 30)}</span>
        </div>
        <span class="history-date">${g.date}</span>
      </div>
    `).join('');
  }

  // Events
  startBtn.addEventListener('click', initGame);
  endBtn.addEventListener('click', () => {
    const sn = getSideNames();
    const resignWinner = currentTurn === 'white' ? sn.black : sn.white;
    triggerEndGame({ message: `🏳 ${resignWinner} wins by resignation!` });
  });
  document.getElementById('rematch-btn').addEventListener('click', () => { winModal.classList.add('hidden'); winModal.style.display = 'none'; initGame(); });
  document.getElementById('swap-btn').addEventListener('click', () => {
    const cur = document.getElementById('color-select').value;
    const next = cur === 'white' ? 'black' : 'white';
    document.getElementById('color-select').value = next;
    playerColor = next;
    selectedSquare = null; validMovesForSelected = [];
    renderBoard();
    if (gameActive && !isPaused && aiMode !== 'local' && currentTurn !== playerColor) setTimeout(makeAIMove, 350);
  });

  document.getElementById('show-moves-toggle').addEventListener('change', (e) => { showMoves = e.target.checked; renderBoard(); });
  document.getElementById('theme-select').addEventListener('change', e => boardEl.dataset.board = e.target.value);
  document.getElementById('piece-select').addEventListener('change', e => boardEl.dataset.piece = e.target.value);
  document.getElementById('fullscreen-btn').addEventListener('click', () => { if (typeof FullScreenHelper !== 'undefined') FullScreenHelper.toggle(document.getElementById('boardContainer')); });
  document.getElementById('clear-history-btn').addEventListener('click', () => { gameHistory = []; localStorage.removeItem('chessHistory'); displayGameHistory(); Toast.info('History cleared'); });

  const oppSelect = document.getElementById('opponent-select');
  oppSelect.addEventListener('change', () => {
    aiMode = oppSelect.value;
    const pnl = document.getElementById('onlinePanel');
    if (pnl) pnl.classList.toggle('hidden', aiMode !== 'online');
  });

  // Socket.IO
  let socket = null, currentRoomCode = null;
  if (typeof io !== 'undefined') {
    socket = io();
    document.getElementById('createBtn')?.addEventListener('click', () => {
      const fee = document.getElementById('entryFee')?.value || 0;
      socket.emit('chess:createRoom', { entryFee: fee }, res => {
        if (!res.ok) return typeof Toast !== 'undefined' && Toast.error(res.message);
        currentRoomCode = res.state.roomCode;
        document.getElementById('inviteBox').textContent = res.state.inviteLink || res.state.roomCode;
        document.getElementById('inviteBox').classList.remove('hidden');
        if (typeof Toast !== 'undefined') Toast.success('Room created!');
      });
    });
    document.getElementById('joinBtn')?.addEventListener('click', () => {
      const code = document.getElementById('roomCode')?.value;
      if (!code) return;
      socket.emit('chess:joinRoom', { roomCode: code }, res => {
        if (!res.ok) return typeof Toast !== 'undefined' && Toast.error(res.message);
        currentRoomCode = res.state.roomCode;
        if (typeof Toast !== 'undefined') Toast.success('Joined!');
      });
    });
  }

  renderBoard();
  displayGameHistory();

  GameSetup.attachGameStatusBar('.board-pane');
  GameSetup.hideSetupControls(['#opponent-select']);

  // Show welcome screen
  if (typeof GameSetup !== 'undefined') {
    const welcomeOverlay = GameSetup.createWelcomeScreen('Chess', '♔', ['local', 'computer', 'match', 'online'], {
      local: (cfg = {}) => {
        aiMode = 'local';
        document.getElementById('opponent-select').value = 'local';
        initGame();
        GameSetup.applySetupStatus({ mode: 'local', players: cfg.players || 2 });
      },
      computer: (cfg = {}) => {
        aiMode = cfg.difficulty || 'medium';
        document.getElementById('opponent-select').value = aiMode;
        initGame();
        GameSetup.applySetupStatus({ mode: 'computer', difficulty: aiMode });
      },
      match: (cfg = {}) => {
        aiMode = cfg.difficulty || 'medium';
        document.getElementById('opponent-select').value = aiMode;
        if (typeof MatchManager !== 'undefined') {
          MatchManager.startMatch('Chess', {
            count: cfg.count || 3,
            player1Name: 'White',
            player2Name: `AI (${aiMode})`
          });
        }
        initGame();
        GameSetup.applySetupStatus({ mode: 'match', difficulty: aiMode, count: cfg.count || 3 });
        if (typeof Toast !== 'undefined') Toast.info(`🏆 Match Mode: ${cfg.count || 3} games`);
      },
      online: () => {
        aiMode = 'online';
        document.getElementById('opponent-select').value = 'online';
        initGame();
        GameSetup.applySetupStatus({ mode: 'online' });
      }
    });

    // Add music selector
    GameSetup.showMusicSelector('.control-pane');
  }
});