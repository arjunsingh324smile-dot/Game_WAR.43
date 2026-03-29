/* =========================================================
   GAME HUB — Main Page Initialization
   by UPENDRA LABS
   ========================================================= */

// Hero particle animation
(function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 20; i++) {
    const span = document.createElement('span');
    span.style.left = Math.random() * 100 + '%';
    span.style.top = Math.random() * 100 + '%';
    span.style.animationDelay = Math.random() * 6 + 's';
    span.style.animationDuration = (4 + Math.random() * 4) + 's';
    container.appendChild(span);
  }
})();

// Auto-play TicTacToe demo on homepage
(function initDemoTTT() {
  const cells = document.querySelectorAll('#demoBoard .ttt-cell');
  if (!cells.length) return;

  const symbols = ['X', 'O'];
  const colors = { X: 'var(--accent)', O: 'var(--success)' };
  let board = Array(9).fill('');
  let moveIndex = 0;

  function playDemo() {
    // Reset
    board = Array(9).fill('');
    cells.forEach(c => { c.textContent = ''; c.style.color = ''; });
    moveIndex = 0;

    const moves = [];
    const available = [0,1,2,3,4,5,6,7,8];
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [available[i], available[j]] = [available[j], available[i]];
    }

    function nextMove() {
      if (moveIndex >= 9) {
        setTimeout(playDemo, 2000);
        return;
      }
      const idx = available[moveIndex];
      const sym = symbols[moveIndex % 2];
      board[idx] = sym;
      cells[idx].textContent = sym;
      cells[idx].style.color = colors[sym];
      cells[idx].style.animation = 'fadeIn 0.3s ease';
      moveIndex++;
      setTimeout(nextMove, 800);
    }

    setTimeout(nextMove, 500);
  }

  playDemo();
})();

// Mini Snake & Ladder demo canvas
(function initDemoSnake() {
  const canvas = document.getElementById('demoSnakeCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = 16;

  function drawBoard() {
    ctx.clearRect(0, 0, 160, 160);
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.05)';
        ctx.fillRect(c * size, r * size, size, size);
      }
    }
  }

  let p1 = { r: 9, c: 0 }, p2 = { r: 9, c: 3 };

  function animateDemo() {
    drawBoard();
    // Player 1
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.arc(p1.c * size + size/2, p1.r * size + size/2, 5, 0, Math.PI * 2);
    ctx.fill();
    // Player 2
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(p2.c * size + size/2, p2.r * size + size/2, 5, 0, Math.PI * 2);
    ctx.fill();

    // Move randomly
    p1.c = (p1.c + 1) % 10;
    if (p1.c === 0) p1.r = Math.max(0, p1.r - 1);
    p2.c = (p2.c + 1) % 10;
    if (p2.c === 0) p2.r = Math.max(0, p2.r - 1);

    if (p1.r <= 0) { p1 = { r: 9, c: 0 }; }
    if (p2.r <= 0) { p2 = { r: 9, c: 3 }; }
  }

  setInterval(animateDemo, 400);
  drawBoard();
})();

// Mini Ludo demo canvas
(function initDemoLudo() {
  const canvas = document.getElementById('demoLudoCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const colors = ['#ef4444', '#10b981', '#f59e0b', '#3b82f6'];

  function draw() {
    ctx.clearRect(0, 0, 160, 160);

    // Draw cross pattern
    ctx.fillStyle = 'rgba(99,102,241,0.08)';
    ctx.fillRect(0, 0, 160, 160);

    // 4 home areas
    const homes = [
      { x: 0, y: 0, color: colors[0] },
      { x: 96, y: 0, color: colors[1] },
      { x: 0, y: 96, color: colors[2] },
      { x: 96, y: 96, color: colors[3] }
    ];

    homes.forEach(h => {
      ctx.fillStyle = h.color + '33';
      ctx.fillRect(h.x, h.y, 64, 64);
      ctx.strokeStyle = h.color + '66';
      ctx.strokeRect(h.x, h.y, 64, 64);
    });

    // Center
    ctx.fillStyle = 'rgba(99,102,241,0.2)';
    ctx.fillRect(64, 64, 32, 32);

    // Paths
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(64, 0, 32, 160);
    ctx.fillRect(0, 64, 160, 32);

    // Animated tokens
    const time = Date.now() / 1000;
    homes.forEach((h, i) => {
      const angle = time * (0.5 + i * 0.3) + i * Math.PI / 2;
      const tx = 80 + Math.cos(angle) * 40;
      const ty = 80 + Math.sin(angle) * 40;
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.arc(tx, ty, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }

  function animate() {
    draw();
    requestAnimationFrame(animate);
  }
  animate();
})();
