/* =========================================================
   ADMIN DASHBOARD — Main JavaScript
   Game Hub by UPENDRA LABS
   ========================================================= */

/* ─── Mock Data ─── */
const MOCK_PLAYERS = [
  { id: 'p1', username: 'ShadowKing', email: 'shadow@game.com', coins: 2450, wins: 34, losses: 12, draws: 5, status: 'online', role: 'user', joined: '2026-01-15', lastSeen: 'Now', avatar: 'S' },
  { id: 'p2', username: 'NeonWolf', email: 'neon@game.com', coins: 1800, wins: 28, losses: 15, draws: 3, status: 'in-game', role: 'user', joined: '2026-01-20', lastSeen: 'Now', avatar: 'N' },
  { id: 'p3', username: 'PixelMaster', email: 'pixel@game.com', coins: 3100, wins: 45, losses: 8, draws: 7, status: 'online', role: 'user', joined: '2026-02-01', lastSeen: 'Now', avatar: 'P' },
  { id: 'p4', username: 'GamerzBoy', email: 'gamerz@game.com', coins: 500, wins: 10, losses: 22, draws: 1, status: 'offline', role: 'user', joined: '2026-02-10', lastSeen: '2h ago', avatar: 'G' },
  { id: 'p5', username: 'LightningBolt', email: 'lightning@game.com', coins: 4200, wins: 55, losses: 5, draws: 10, status: 'online', role: 'user', joined: '2026-01-05', lastSeen: 'Now', avatar: 'L' },
  { id: 'p6', username: 'DarkPhoenix', email: 'dark@game.com', coins: 900, wins: 15, losses: 18, draws: 4, status: 'offline', role: 'user', joined: '2026-02-15', lastSeen: '5h ago', avatar: 'D' },
  { id: 'p7', username: 'StarSlayer', email: 'star@game.com', coins: 2200, wins: 30, losses: 14, draws: 6, status: 'in-game', role: 'user', joined: '2026-01-25', lastSeen: 'Now', avatar: 'S' },
  { id: 'p8', username: 'MysticRider', email: 'mystic@game.com', coins: 1500, wins: 20, losses: 20, draws: 2, status: 'online', role: 'user', joined: '2026-02-05', lastSeen: 'Now', avatar: 'M' },
  { id: 'p9', username: 'ThunderStrike', email: 'thunder@game.com', coins: 3500, wins: 40, losses: 10, draws: 8, status: 'online', role: 'user', joined: '2026-01-12', lastSeen: 'Now', avatar: 'T' },
  { id: 'p10', username: 'CyberNinja', email: 'cyber@game.com', coins: 750, wins: 12, losses: 25, draws: 0, status: 'offline', role: 'user', joined: '2026-03-01', lastSeen: '1d ago', avatar: 'C' },
  { id: 'p11', username: 'CosmicDuke', email: 'cosmic@game.com', coins: 5000, wins: 60, losses: 3, draws: 12, status: 'online', role: 'user', joined: '2026-01-02', lastSeen: 'Now', avatar: 'C' },
  { id: 'p12', username: 'IronValley', email: 'iron@game.com', coins: 1100, wins: 18, losses: 16, draws: 3, status: 'in-game', role: 'user', joined: '2026-02-20', lastSeen: 'Now', avatar: 'I' },
];

const GAME_TYPES = [
  { id: 'tictactoe', name: 'Tic Tac Toe', emoji: '❌⭕', players: '2', duration: '~3 min', url: '/games/tictactoe.html', gradient: 'linear-gradient(135deg, #6366f1, #a855f7)' },
  { id: 'chess', name: 'Chess', emoji: '♟️♚', players: '2', duration: '~15 min', url: '/games/chess.html', gradient: 'linear-gradient(135deg, #1e293b, #475569)' },
  { id: 'rockpaper', name: 'Rock Paper Scissors', emoji: '✊✋✌', players: '2', duration: '~2 min', url: '/games/rockpaper.html', gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
  { id: 'tigergoat', name: 'Tiger & Goat', emoji: '🐯🐐', players: '2', duration: '~10 min', url: '/games/tigergoat.html', gradient: 'linear-gradient(135deg, #10b981, #059669)' },
  { id: 'snake', name: 'Snake & Ladder', emoji: '🐍🪜', players: '2-4', duration: '~10 min', url: '/games/snake.html', gradient: 'linear-gradient(135deg, #3b82f6, #06b6d4)' },
  { id: 'ludo', name: 'Ludo', emoji: '🎲🏠', players: '2-4', duration: '~20 min', url: '/games/ludo.html', gradient: 'linear-gradient(135deg, #f97316, #dc2626)' },
];

const MOCK_MATCHES = [
  { id: 'm1', game: 'tictactoe', status: 'ongoing', players: ['ShadowKing', 'NeonWolf'], rounds: 3, entryFee: 50, prize: 90, created: '2026-03-29T14:00:00', winner: null },
  { id: 'm2', game: 'chess', status: 'upcoming', players: ['PixelMaster', 'LightningBolt'], rounds: 1, entryFee: 100, prize: 180, created: '2026-03-29T15:00:00', winner: null },
  { id: 'm3', game: 'rockpaper', status: 'completed', players: ['GamerzBoy', 'StarSlayer'], rounds: 5, entryFee: 20, prize: 35, created: '2026-03-29T10:00:00', winner: 'StarSlayer' },
  { id: 'm4', game: 'tigergoat', status: 'completed', players: ['MysticRider', 'ThunderStrike'], rounds: 1, entryFee: 75, prize: 135, created: '2026-03-28T18:00:00', winner: 'ThunderStrike' },
  { id: 'm5', game: 'snake', status: 'ongoing', players: ['IronValley', 'CosmicDuke', 'CyberNinja'], rounds: 1, entryFee: 30, prize: 80, created: '2026-03-29T13:30:00', winner: null },
  { id: 'm6', game: 'ludo', status: 'completed', players: ['ShadowKing', 'PixelMaster', 'DarkPhoenix', 'GamerzBoy'], rounds: 1, entryFee: 40, prize: 140, created: '2026-03-27T20:00:00', winner: 'PixelMaster' },
  { id: 'm7', game: 'tictactoe', status: 'completed', players: ['LightningBolt', 'NeonWolf'], rounds: 3, entryFee: 50, prize: 90, created: '2026-03-28T09:00:00', winner: 'LightningBolt' },
  { id: 'm8', game: 'chess', status: 'upcoming', players: ['CosmicDuke'], rounds: 1, entryFee: 200, prize: 350, created: '2026-03-30T10:00:00', winner: null },
];

const MOCK_TRANSACTIONS = [
  { id: 't1', user: 'ShadowKing', type: 'purchase', amount: 500, method: 'Card', status: 'completed', date: '2026-03-29T12:00:00' },
  { id: 't2', user: 'NeonWolf', type: 'credit', amount: 90, method: 'Match Win', status: 'completed', date: '2026-03-29T11:30:00' },
  { id: 't3', user: 'PixelMaster', type: 'debit', amount: 100, method: 'Entry Fee', status: 'completed', date: '2026-03-29T10:00:00' },
  { id: 't4', user: 'GamerzBoy', type: 'purchase', amount: 200, method: 'eSewa', status: 'completed', date: '2026-03-29T09:00:00' },
  { id: 't5', user: 'LightningBolt', type: 'reward', amount: 50, method: 'Daily Bonus', status: 'completed', date: '2026-03-29T08:00:00' },
  { id: 't6', user: 'CosmicDuke', type: 'debit', amount: 200, method: 'Entry Fee', status: 'completed', date: '2026-03-28T22:00:00' },
  { id: 't7', user: 'ThunderStrike', type: 'credit', amount: 135, method: 'Match Win', status: 'completed', date: '2026-03-28T18:30:00' },
  { id: 't8', user: 'DarkPhoenix', type: 'purchase', amount: 300, method: 'Khalti', status: 'pending', date: '2026-03-28T15:00:00' },
  { id: 't9', user: 'StarSlayer', type: 'credit', amount: 35, method: 'Match Win', status: 'completed', date: '2026-03-29T10:30:00' },
  { id: 't10', user: 'MysticRider', type: 'debit', amount: 75, method: 'Entry Fee', status: 'completed', date: '2026-03-28T17:45:00' },
  { id: 't11', user: 'IronValley', type: 'purchase', amount: 1000, method: 'Card', status: 'completed', date: '2026-03-27T14:00:00' },
  { id: 't12', user: 'CyberNinja', type: 'reward', amount: 100, method: 'Signup Bonus', status: 'completed', date: '2026-03-01T10:00:00' },
];

const MOCK_NOTIFICATIONS = [
  { icon: '👤', bg: 'var(--accent-soft)', title: 'New Player Joined', text: 'CyberNinja registered and received 100 bonus coins', time: '2 min ago' },
  { icon: '🎮', bg: 'var(--success-soft)', title: 'Match Started', text: 'ShadowKing vs NeonWolf — Tic Tac Toe (50 coins)', time: '5 min ago' },
  { icon: '🪙', bg: 'var(--warning-soft)', title: 'Coin Purchase', text: 'ShadowKing purchased 500 coins via Card', time: '12 min ago' },
  { icon: '🏆', bg: 'var(--info-soft)', title: 'Match Completed', text: 'StarSlayer won Rock Paper Scissors (+35 coins)', time: '30 min ago' },
  { icon: '⚠️', bg: 'var(--danger-soft)', title: 'Pending Transaction', text: 'DarkPhoenix\'s Khalti payment needs review', time: '1h ago' },
  { icon: '🎲', bg: 'var(--success-soft)', title: 'Match Created', text: 'Chess match: PixelMaster vs LightningBolt (100 coins)', time: '2h ago' },
  { icon: '📊', bg: 'var(--accent-soft)', title: 'Daily Report', text: 'Revenue up 15% from yesterday. 24 matches played.', time: '3h ago' },
];

const ADMIN_PROFILE = {
  username: 'AdminMaster',
  email: 'admin@gamehub.com',
  fullName: 'Upendra Singh',
  phone: '+977-9800000000',
  joined: '2026-01-01',
  avatar: '👑'
};

/* ─── Section Navigation ─── */
function switchSection(sectionId) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));

  const section = document.getElementById(sectionId);
  const link = document.querySelector(`[data-section="${sectionId}"]`);
  if (section) section.classList.add('active');
  if (link) link.classList.add('active');

  // Close mobile sidebar
  document.querySelector('.admin-sidebar')?.classList.remove('open');
  document.querySelector('.sidebar-overlay')?.classList.remove('open');
}

/* ─── Initialize Sidebar ─── */
function initSidebar() {
  document.querySelectorAll('.sidebar-link[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchSection(link.dataset.section);
    });
  });

  // Mobile toggle
  const toggle = document.querySelector('.sidebar-toggle');
  const sidebar = document.querySelector('.admin-sidebar');
  const overlay = document.querySelector('.sidebar-overlay');

  if (toggle) {
    toggle.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      overlay?.classList.toggle('open');
    });
  }

  if (overlay) {
    overlay.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      overlay?.classList.remove('open');
    });
  }
}

/* ─── Render Dashboard KPIs ─── */
function renderDashboard() {
  const totalPlayers = MOCK_PLAYERS.length;
  const onlinePlayers = MOCK_PLAYERS.filter(p => p.status === 'online' || p.status === 'in-game').length;
  const activeMatches = MOCK_MATCHES.filter(m => m.status === 'ongoing').length;
  const totalCoins = MOCK_PLAYERS.reduce((a, p) => a + p.coins, 0);
  const totalRevenue = MOCK_TRANSACTIONS.filter(t => t.type === 'purchase').reduce((a, t) => a + t.amount, 0);

  document.getElementById('kpiTotalPlayers').textContent = totalPlayers;
  document.getElementById('kpiOnlinePlayers').textContent = onlinePlayers;
  document.getElementById('kpiActiveMatches').textContent = activeMatches;
  document.getElementById('kpiTotalRevenue').textContent = totalRevenue.toLocaleString();

  // Activity feed
  const feed = document.getElementById('activityFeed');
  if (feed) {
    const colors = ['var(--accent)', 'var(--success)', 'var(--warning)', 'var(--danger)', 'var(--info)'];
    feed.innerHTML = MOCK_NOTIFICATIONS.slice(0, 6).map((n, i) => `
      <div class="activity-item">
        <div class="activity-dot" style="background:${colors[i % colors.length]}"></div>
        <div class="activity-text">${n.title}: ${n.text}</div>
        <div class="activity-time">${n.time}</div>
      </div>
    `).join('');
  }
}

/* ─── Render Charts ─── */
function renderCharts() {
  // Revenue Chart
  const revenueCtx = document.getElementById('revenueChart');
  if (revenueCtx && window.Chart) {
    new Chart(revenueCtx.getContext('2d'), {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Revenue (coins)',
          data: [320, 450, 380, 520, 610, 480, 700],
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#6366f1',
          pointBorderWidth: 0,
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b', font: { size: 11 } } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b', font: { size: 11 } } }
        }
      }
    });
  }

  // Game Distribution Chart
  const gameDistCtx = document.getElementById('gameDistChart');
  if (gameDistCtx && window.Chart) {
    new Chart(gameDistCtx.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: ['Tic Tac Toe', 'Chess', 'RPS', 'Tiger Goat', 'Snake', 'Ludo'],
        datasets: [{
          data: [30, 20, 15, 12, 13, 10],
          backgroundColor: ['#6366f1', '#475569', '#ef4444', '#10b981', '#3b82f6', '#f97316'],
          borderWidth: 0,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#94a3b8', padding: 12, font: { size: 11 }, usePointStyle: true }
          }
        },
        cutout: '65%'
      }
    });
  }
}

/* ─── Render Analytics Charts ─── */
function renderAnalyticsCharts() {
  // User Growth
  const userGrowthCtx = document.getElementById('userGrowthChart');
  if (userGrowthCtx && window.Chart) {
    new Chart(userGrowthCtx.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'New Users',
          data: [8, 15, 22, 18, 30, 12],
          backgroundColor: 'rgba(99, 102, 241, 0.6)',
          borderColor: '#6366f1',
          borderWidth: 1,
          borderRadius: 6,
          barPercentage: 0.6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#64748b' } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } }
        }
      }
    });
  }

  // Coin Circulation
  const coinCircCtx = document.getElementById('coinCircChart');
  if (coinCircCtx && window.Chart) {
    new Chart(coinCircCtx.getContext('2d'), {
      type: 'line',
      data: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        datasets: [
          { label: 'Purchased', data: [2000, 3500, 2800, 4200], borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.4, borderWidth: 2 },
          { label: 'Spent', data: [1500, 2800, 2200, 3600], borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', fill: true, tension: 0.4, borderWidth: 2 },
          { label: 'Rewards', data: [500, 800, 600, 1000], borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.1)', fill: true, tension: 0.4, borderWidth: 2 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#94a3b8', padding: 15, usePointStyle: true } } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } }
        }
      }
    });
  }

  // Match Engagement
  const engagementCtx = document.getElementById('engagementChart');
  if (engagementCtx && window.Chart) {
    new Chart(engagementCtx.getContext('2d'), {
      type: 'radar',
      data: {
        labels: ['Tic Tac Toe', 'Chess', 'RPS', 'Tiger Goat', 'Snake', 'Ludo'],
        datasets: [{
          label: 'Popularity',
          data: [85, 70, 60, 55, 65, 50],
          backgroundColor: 'rgba(99, 102, 241, 0.2)',
          borderColor: '#6366f1',
          borderWidth: 2,
          pointBackgroundColor: '#6366f1'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          r: {
            grid: { color: 'rgba(255,255,255,0.08)' },
            angleLines: { color: 'rgba(255,255,255,0.08)' },
            ticks: { color: '#64748b', backdropColor: 'transparent' },
            pointLabels: { color: '#94a3b8', font: { size: 11 } }
          }
        }
      }
    });
  }

  // Revenue Trend
  const revTrendCtx = document.getElementById('revTrendChart');
  if (revTrendCtx && window.Chart) {
    new Chart(revTrendCtx.getContext('2d'), {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'Monthly Revenue',
          data: [1200, 2100, 3400, 2800, 4500, 5200],
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.15)',
          fill: true,
          tension: 0.4,
          borderWidth: 2,
          pointRadius: 5,
          pointBackgroundColor: '#10b981'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } }
        }
      }
    });
  }
}

/* ─── Render Matches Section ─── */
function renderMatches(filter = 'all') {
  const container = document.getElementById('matchesList');
  if (!container) return;

  let matches = MOCK_MATCHES;
  if (filter !== 'all') matches = matches.filter(m => m.status === filter);

  const gameMap = {};
  GAME_TYPES.forEach(g => gameMap[g.id] = g);

  container.innerHTML = matches.map(m => {
    const game = gameMap[m.game] || {};
    const statusColors = { upcoming: 'badge-info', ongoing: 'badge-warning', completed: 'badge-success' };
    return `
      <div class="match-card">
        <div class="match-card-top">
          <div class="match-game-type">
            <span class="game-emoji">${game.emoji || '🎮'}</span>
            <span>${game.name || m.game}</span>
          </div>
          <span class="badge ${statusColors[m.status] || 'badge-neutral'}">${m.status}</span>
        </div>
        <div class="match-card-details">
          <div class="match-detail">
            <div class="match-detail-value">${m.rounds}</div>
            <div class="match-detail-label">Rounds</div>
          </div>
          <div class="match-detail">
            <div class="match-detail-value">🪙 ${m.entryFee}</div>
            <div class="match-detail-label">Entry Fee</div>
          </div>
          <div class="match-detail">
            <div class="match-detail-value">🏆 ${m.prize}</div>
            <div class="match-detail-label">Prize Pool</div>
          </div>
        </div>
        <div class="match-players-strip">
          ${m.players.map(p => `<div class="match-player-mini" title="${p}">${p.charAt(0)}</div>`).join('')}
          <span class="text-xs text-muted" style="margin-left:8px">${m.players.length} player${m.players.length > 1 ? 's' : ''}</span>
        </div>
        ${m.winner ? `<div class="text-sm" style="color:var(--success)">🏆 Winner: <b>${m.winner}</b></div>` : ''}
        <div style="display:flex;gap:6px;margin-top:12px">
          ${m.status === 'upcoming' ? `<button class="btn btn-sm btn-primary" onclick="Toast.success('Match started!')">▶ Start</button>` : ''}
          ${m.status === 'ongoing' ? `<button class="btn btn-sm btn-warning" onclick="Toast.warning('Match paused!')">⏸ Pause</button>` : ''}
          <button class="btn btn-sm btn-ghost" onclick="Toast.info('Match details viewed')">👁 View</button>
          ${m.status !== 'completed' ? `<button class="btn btn-sm btn-danger" onclick="Toast.error('Match cancelled!')">✕</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  if (matches.length === 0) {
    container.innerHTML = '<div class="card text-center" style="padding:40px"><p class="text-muted">No matches found</p></div>';
  }
}

/* ─── Render Players Section ─── */
function renderPlayers(filter = 'all') {
  const container = document.getElementById('playersList');
  if (!container) return;

  let players = MOCK_PLAYERS;
  if (filter === 'online') players = players.filter(p => p.status === 'online');
  else if (filter === 'offline') players = players.filter(p => p.status === 'offline');
  else if (filter === 'in-game') players = players.filter(p => p.status === 'in-game');

  const search = document.getElementById('playerSearch')?.value?.toLowerCase() || '';
  if (search) players = players.filter(p => p.username.toLowerCase().includes(search) || p.email.toLowerCase().includes(search));

  container.innerHTML = players.map(p => {
    const statusDot = p.status === 'online' ? 'var(--success)' : p.status === 'in-game' ? 'var(--warning)' : 'var(--text-muted)';
    const statusBadge = p.status === 'online' ? 'badge-success' : p.status === 'in-game' ? 'badge-warning' : 'badge-neutral';
    return `
      <div class="player-card">
        <div class="player-card-header">
          <div class="player-card-avatar" style="position:relative">
            ${p.avatar}
            <span style="position:absolute;bottom:0;right:0;width:12px;height:12px;border-radius:50%;background:${statusDot};border:2px solid var(--bg-card)"></span>
          </div>
          <div class="player-card-info">
            <h4>${p.username}</h4>
            <div class="player-email">${p.email}</div>
            <span class="badge ${statusBadge}" style="margin-top:4px">${p.status}</span>
          </div>
        </div>
        <div class="player-card-stats">
          <div class="player-stat">
            <div class="player-stat-value" style="color:var(--success)">${p.wins}</div>
            <div class="player-stat-label">Wins</div>
          </div>
          <div class="player-stat">
            <div class="player-stat-value" style="color:var(--danger)">${p.losses}</div>
            <div class="player-stat-label">Losses</div>
          </div>
          <div class="player-stat">
            <div class="player-stat-value" style="color:var(--warning)">🪙 ${p.coins}</div>
            <div class="player-stat-label">Coins</div>
          </div>
        </div>
        <div class="player-card-actions">
          <button class="btn btn-sm btn-success" onclick="addCoinsToPlayer('${p.id}', '${p.username}')">+ Coins</button>
          <button class="btn btn-sm btn-ghost" onclick="Toast.info('Profile: ${p.username}')">Profile</button>
          <button class="btn btn-sm btn-danger" onclick="Toast.error('${p.username} banned!')">Ban</button>
        </div>
      </div>
    `;
  }).join('');

  if (players.length === 0) {
    container.innerHTML = '<div class="card text-center" style="padding:40px"><p class="text-muted">No players found</p></div>';
  }
}

function addCoinsToPlayer(id, name) {
  const amount = prompt(`Add coins to ${name}:`, '100');
  if (amount && !isNaN(amount)) {
    const player = MOCK_PLAYERS.find(p => p.id === id);
    if (player) player.coins += parseInt(amount);
    Toast.success(`${amount} coins added to ${name}!`);
    renderPlayers();
  }
}

/* ─── Render Games Section ─── */
function renderGames() {
  const container = document.getElementById('gamesList');
  if (!container) return;

  container.innerHTML = GAME_TYPES.map(g => `
    <div class="game-manage-card">
      <div class="game-manage-banner" style="background:${g.gradient}">
        <span>${g.emoji}</span>
      </div>
      <div class="game-manage-body">
        <h3>${g.name}</h3>
        <p>${g.players} Players • ${g.duration}</p>
        <div class="game-manage-meta">
          <span class="badge badge-success">Active</span>
          <span class="badge badge-primary">${g.players} Players</span>
        </div>
        <div class="game-manage-actions">
          <a href="${g.url}" class="btn btn-sm btn-primary" target="_blank">🎮 Play</a>
          <button class="btn btn-sm btn-ghost" onclick="Toast.info('${g.name} settings opened')">⚙ Config</button>
        </div>
      </div>
    </div>
  `).join('');
}

/* ─── Render Coins Section ─── */
function renderCoins(filter = 'all') {
  const tbody = document.getElementById('transactionsBody');
  if (!tbody) return;

  let txs = MOCK_TRANSACTIONS;
  if (filter !== 'all') txs = txs.filter(t => t.type === filter);

  const typeColors = { purchase: 'badge-success', credit: 'badge-info', debit: 'badge-danger', reward: 'badge-warning' };
  const typeIcons = { purchase: '💰', credit: '📈', debit: '📉', reward: '🎁' };

  tbody.innerHTML = txs.map(t => `
    <tr>
      <td><span style="font-size:0.8rem">${typeIcons[t.type] || '•'}</span> ${t.id}</td>
      <td><b>${t.user}</b></td>
      <td><span class="badge ${typeColors[t.type] || 'badge-neutral'}">${t.type}</span></td>
      <td style="font-weight:700;color:${t.type === 'debit' ? 'var(--danger)' : 'var(--success)'}">
        ${t.type === 'debit' ? '-' : '+'}${t.amount} 🪙
      </td>
      <td>${t.method}</td>
      <td><span class="badge ${t.status === 'completed' ? 'badge-success' : 'badge-warning'}">${t.status}</span></td>
      <td class="text-muted text-sm">${new Date(t.date).toLocaleString()}</td>
    </tr>
  `).join('');

  // Update economy totals
  const totalPurchased = MOCK_TRANSACTIONS.filter(t => t.type === 'purchase').reduce((a, t) => a + t.amount, 0);
  const totalSpent = MOCK_TRANSACTIONS.filter(t => t.type === 'debit').reduce((a, t) => a + t.amount, 0);
  const totalRewarded = MOCK_TRANSACTIONS.filter(t => t.type === 'reward').reduce((a, t) => a + t.amount, 0);

  const el1 = document.getElementById('ecoPurchased');
  const el2 = document.getElementById('ecoSpent');
  const el3 = document.getElementById('ecoRewarded');
  if (el1) el1.textContent = totalPurchased.toLocaleString();
  if (el2) el2.textContent = totalSpent.toLocaleString();
  if (el3) el3.textContent = totalRewarded.toLocaleString();
}

/* ─── Render History Section ─── */
function renderHistory() {
  const tbody = document.getElementById('historyBody');
  if (!tbody) return;

  const gameMap = {};
  GAME_TYPES.forEach(g => gameMap[g.id] = g);

  const completedMatches = MOCK_MATCHES.filter(m => m.status === 'completed');

  tbody.innerHTML = completedMatches.map(m => {
    const game = gameMap[m.game] || {};
    return `
      <tr>
        <td>${game.emoji || '🎮'} ${game.name || m.game}</td>
        <td>${m.players.join(', ')}</td>
        <td style="color:var(--success);font-weight:700">${m.winner || '-'}</td>
        <td>🪙 ${m.prize}</td>
        <td>${m.rounds}</td>
        <td class="text-muted text-sm">${new Date(m.created).toLocaleString()}</td>
      </tr>
    `;
  }).join('');
}

/* ─── Notifications ─── */
function toggleNotifications() {
  const panel = document.getElementById('notifPanel');
  if (panel) panel.classList.toggle('open');
}

function renderNotifications() {
  const list = document.getElementById('notifList');
  if (!list) return;

  list.innerHTML = MOCK_NOTIFICATIONS.map(n => `
    <div class="notif-item">
      <div class="notif-icon" style="background:${n.bg}">${n.icon}</div>
      <div class="notif-content">
        <div class="notif-title">${n.title}</div>
        <div class="notif-text">${n.text}</div>
        <div class="notif-time">${n.time}</div>
      </div>
    </div>
  `).join('');
}

/* ─── Create Match Modal ─── */
function openCreateMatchModal() {
  const overlay = document.getElementById('createMatchModal');
  if (overlay) overlay.classList.add('active');
}

function closeCreateMatchModal() {
  const overlay = document.getElementById('createMatchModal');
  if (overlay) overlay.classList.remove('active');
}

function handleCreateMatch(e) {
  e.preventDefault();
  const gameType = document.getElementById('matchGameType').value;
  const rounds = document.getElementById('matchRounds').value;
  const entryFee = document.getElementById('matchEntryFee').value;
  const prize = document.getElementById('matchPrize').value;

  const game = GAME_TYPES.find(g => g.id === gameType);
  Toast.success(`Match created: ${game?.name || gameType} — ${rounds} round(s), ${entryFee} entry, ${prize} prize!`);
  closeCreateMatchModal();

  MOCK_MATCHES.unshift({
    id: 'm' + (MOCK_MATCHES.length + 1),
    game: gameType,
    status: 'upcoming',
    players: [],
    rounds: parseInt(rounds),
    entryFee: parseInt(entryFee),
    prize: parseInt(prize),
    created: new Date().toISOString(),
    winner: null
  });
  renderMatches();
}

/* ─── Settings ─── */
function initSettings() {
  // Profile info
  document.getElementById('settingsName')?.setAttribute('value', ADMIN_PROFILE.fullName);
  document.getElementById('settingsEmail')?.setAttribute('value', ADMIN_PROFILE.email);
  document.getElementById('settingsPhone')?.setAttribute('value', ADMIN_PROFILE.phone);
  document.getElementById('settingsUsername')?.setAttribute('value', ADMIN_PROFILE.username);

  // Theme
  const mode = localStorage.getItem('ghMode') || 'dark';
  const modeSelect = document.getElementById('adminThemeMode');
  if (modeSelect) modeSelect.value = mode;
}

function handleProfileSave(e) {
  e.preventDefault();
  Toast.success('Profile updated successfully!');
}

function handleAdminThemeChange(mode) {
  ModeManager.apply(mode);
}

/* ─── Admin Buy Coins ─── */
function adminBuyCoins() {
  const amount = prompt('Enter coin amount to add to admin wallet:', '500');
  if (amount && !isNaN(amount)) {
    Toast.success(`${amount} coins added to your admin wallet!`);
  }
}

/* ─── Filters ─── */
function setMatchFilter(filter, btn) {
  document.querySelectorAll('#matchFilters .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderMatches(filter);
}

function setPlayerFilter(filter, btn) {
  document.querySelectorAll('#playerFilters .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPlayers(filter);
}

function setCoinFilter(filter, btn) {
  document.querySelectorAll('#coinFilters .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderCoins(filter);
}

/* ─── Initialize ─── */
function initAdmin() {
  initSidebar();
  renderDashboard();
  renderCharts();
  renderMatches();
  renderPlayers();
  renderGames();
  renderCoins();
  renderHistory();
  renderNotifications();
  renderAnalyticsCharts();
  initSettings();

  // Search
  const playerSearch = document.getElementById('playerSearch');
  if (playerSearch) {
    playerSearch.addEventListener('input', () => renderPlayers());
  }

  // Global search
  const globalSearch = document.getElementById('globalSearch');
  if (globalSearch) {
    globalSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        Toast.info(`Searching for: ${globalSearch.value}`);
      }
    });
  }
}

// Auto-init
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}
