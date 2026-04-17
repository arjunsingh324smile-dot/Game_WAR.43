/* =========================================================
   PLAYER DASHBOARD — Main JavaScript
   Game Hub by UPENDRA LABS
   ========================================================= */

/* ─── Mock Data ─── */
const PLAYER_PROFILE = {
  username: 'PlayerOne',
  email: 'player@gamehub.com',
  coins: 2500,
  level: 'Pro Gamer',
  wins: 34,
  losses: 12,
  draws: 5,
  totalGames: 51,
  rank: '#8',
  joinDate: '2026-01-15'
};

const ONLINE_PLAYERS = [
  { id: 'op1', username: 'ShadowKing', status: 'online', level: 'Legend', avatar: 'S', gradient: 'linear-gradient(135deg, #6366f1, #a855f7)' },
  { id: 'op2', username: 'NeonWolf', status: 'in-game', level: 'Master', avatar: 'N', gradient: 'linear-gradient(135deg, #10b981, #3b82f6)' },
  { id: 'op3', username: 'PixelMaster', status: 'online', level: 'Pro', avatar: 'P', gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
  { id: 'op4', username: 'CosmicDuke', status: 'online', level: 'Elite', avatar: 'C', gradient: 'linear-gradient(135deg, #3b82f6, #06b6d4)' },
  { id: 'op5', username: 'ThunderStrike', status: 'online', level: 'Diamond', avatar: 'T', gradient: 'linear-gradient(135deg, #f97316, #dc2626)' },
];

const GAME_TYPES = [
  { id: 'tictactoe', name: 'Tic Tac Toe', emoji: '❌⭕', players: '2', duration: '~3 min', url: '/games/tictactoe.html', gradient: 'linear-gradient(135deg, #6366f1, #a855f7)' },
  { id: 'chess', name: 'Chess', emoji: '♟️♚', players: '2', duration: '~15 min', url: '/games/chess.html', gradient: 'linear-gradient(135deg, #1e293b, #475569)' },
  { id: 'rockpaper', name: 'Rock Paper Scissors', emoji: '✊✋✌', players: '2', duration: '~2 min', url: '/games/rockpaper.html', gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
  { id: 'tigergoat', name: 'Tiger & Goat', emoji: '🐯🐐', players: '2', duration: '~10 min', url: '/games/tigergoat.html', gradient: 'linear-gradient(135deg, #10b981, #059669)' },
  { id: 'snake', name: 'Snake & Ladder', emoji: '🐍🪜', players: '2-4', duration: '~10 min', url: '/games/snake.html', gradient: 'linear-gradient(135deg, #3b82f6, #06b6d4)' },
  { id: 'ludo', name: 'Ludo', emoji: '🎲🏠', players: '2-4', duration: '~20 min', url: '/games/ludo.html', gradient: 'linear-gradient(135deg, #f97316, #dc2626)' },
];

const PLAYER_MATCHES = [
  { id: 'pm1', game: 'tictactoe', opponent: 'ShadowKing', result: 'win', coins: '+45', date: '2026-03-29', type: 'invite' },
  { id: 'pm2', game: 'chess', opponent: 'NeonWolf', result: 'loss', coins: '-50', date: '2026-03-28', type: 'coin' },
  { id: 'pm3', game: 'rockpaper', opponent: 'PixelMaster', result: 'win', coins: '+20', date: '2026-03-28', type: 'invite' },
  { id: 'pm4', game: 'tigergoat', opponent: 'CosmicDuke', result: 'draw', coins: '0', date: '2026-03-27', type: 'free' },
  { id: 'pm5', game: 'ludo', opponent: 'ThunderStrike + 2 more', result: 'win', coins: '+120', date: '2026-03-26', type: 'coin' },
  { id: 'pm6', game: 'snake', opponent: 'ShadowKing', result: 'loss', coins: '-30', date: '2026-03-25', type: 'coin' },
];

const PLAYER_TRANSACTIONS = [
  { id: 'pt1', type: 'purchase', desc: 'Bought 500 coins', amount: '+500', method: 'Card', date: '2026-03-29' },
  { id: 'pt2', type: 'credit', desc: 'Won TicTacToe vs ShadowKing', amount: '+45', method: 'Match Win', date: '2026-03-29' },
  { id: 'pt3', type: 'debit', desc: 'Chess entry fee', amount: '-50', method: 'Entry Fee', date: '2026-03-28' },
  { id: 'pt4', type: 'credit', desc: 'Won RPS vs PixelMaster', amount: '+20', method: 'Match Win', date: '2026-03-28' },
  { id: 'pt5', type: 'reward', desc: 'Daily login bonus', amount: '+25', method: 'Reward', date: '2026-03-28' },
  { id: 'pt6', type: 'debit', desc: 'Ludo entry fee', amount: '-40', method: 'Entry Fee', date: '2026-03-26' },
  { id: 'pt7', type: 'credit', desc: 'Won Ludo tournament', amount: '+120', method: 'Match Win', date: '2026-03-26' },
  { id: 'pt8', type: 'reward', desc: 'Signup bonus', amount: '+100', method: 'Bonus', date: '2026-01-15' },
];

const INVITED_MATCHES = [
  { id: 'im1', game: 'chess', from: 'ShadowKing', entryFee: 100, prize: 180, rounds: 1, time: '2026-03-30T10:00:00' },
  { id: 'im2', game: 'tictactoe', from: 'CosmicDuke', entryFee: 50, prize: 90, rounds: 3, time: '2026-03-30T14:00:00' },
  { id: 'im3', game: 'rockpaper', from: 'NeonWolf', entryFee: 0, prize: 0, rounds: 5, time: '2026-03-30T16:00:00' },
];

/* ─── Section Navigation ─── */
function switchPlayerSection(sectionId) {
  document.querySelectorAll('.player-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));

  const section = document.getElementById(sectionId);
  const link = document.querySelector(`[data-section="${sectionId}"]`);
  if (section) section.classList.add('active');
  if (link) link.classList.add('active');

  document.querySelector('.player-sidebar')?.classList.remove('open');
  document.querySelector('.player-sidebar-overlay')?.classList.remove('open');
}

/* ─── Initialize ─── */
function initPlayerDashboard() {
  // Sidebar navigation
  document.querySelectorAll('.sidebar-link[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchPlayerSection(link.dataset.section);
    });
  });

  // Mobile toggle
  const toggle = document.querySelector('.player-sidebar-toggle');
  const sidebar = document.querySelector('.player-sidebar');
  const overlay = document.querySelector('.player-sidebar-overlay');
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

  renderDashboard();
  renderOnlinePlayers();
  renderGames();
  renderMyMatches();
  renderWallet();
  renderHistory();
  renderPlayerSettings();
}

/* ─── Dashboard ─── */
function renderDashboard() {
  document.getElementById('playerUsername').textContent = PLAYER_PROFILE.username;
  document.getElementById('playerLevel').textContent = PLAYER_PROFILE.level;
  document.getElementById('dashCoins').textContent = PLAYER_PROFILE.coins.toLocaleString();
  document.getElementById('dashWins').textContent = PLAYER_PROFILE.wins;
  document.getElementById('dashLosses').textContent = PLAYER_PROFILE.losses;
  document.getElementById('dashRank').textContent = PLAYER_PROFILE.rank;
  document.getElementById('sidebarCoins').textContent = '🪙 ' + PLAYER_PROFILE.coins.toLocaleString();

  // Recent activity
  const recent = document.getElementById('recentActivity');
  if (recent) {
    recent.innerHTML = PLAYER_MATCHES.slice(0, 4).map(m => {
      const game = GAME_TYPES.find(g => g.id === m.game);
      const resultColor = m.result === 'win' ? 'var(--success)' : m.result === 'loss' ? 'var(--danger)' : 'var(--warning)';
      const resultBadge = m.result === 'win' ? 'badge-success' : m.result === 'loss' ? 'badge-danger' : 'badge-warning';
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)">
          <span style="font-size:1.3rem">${game?.emoji || '🎮'}</span>
          <div style="flex:1;min-width:0">
            <div style="font-weight:600;font-size:0.88rem">${game?.name || m.game}</div>
            <div style="font-size:0.75rem;color:var(--text-muted)">vs ${m.opponent}</div>
          </div>
          <span class="badge ${resultBadge}">${m.result}</span>
          <span style="font-weight:700;font-size:0.85rem;color:${resultColor}">${m.coins}</span>
        </div>
      `;
    }).join('');
  }

  // Invited matches (dashboard mini view)
  const invites = document.getElementById('dashInvites');
  if (invites) {
    invites.innerHTML = INVITED_MATCHES.slice(0, 2).map(m => {
      const game = GAME_TYPES.find(g => g.id === m.game);
      return `
        <div class="invite-card" style="margin-bottom:10px">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
            <span style="font-size:1.5rem">${game?.emoji || '🎮'}</span>
            <div>
              <div style="font-weight:700;font-size:0.9rem">${game?.name || m.game}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">From: ${m.from}</div>
            </div>
            ${m.entryFee > 0 ? `<span class="badge badge-warning" style="margin-left:auto">🪙 ${m.entryFee}</span>` : '<span class="badge badge-success" style="margin-left:auto">Free</span>'}
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-sm btn-success" style="flex:1" onclick="Toast.success('You joined the ${game?.name} match!')">✓ Accept</button>
            <button class="btn btn-sm btn-ghost" onclick="Toast.info('Invite declined')">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }
}

/* ─── Online Players ─── */
function renderOnlinePlayers() {
  const container = document.getElementById('onlinePlayers');
  if (!container) return;

  container.innerHTML = ONLINE_PLAYERS.map(p => `
    <div class="online-player-item">
      <div class="online-player-avatar" style="background:${p.gradient}">
        ${p.avatar}
        <span class="status-ring" style="background:${p.status === 'online' ? 'var(--success)' : 'var(--warning)'}"></span>
      </div>
      <div class="online-player-info">
        <div class="online-player-name">${p.username}</div>
        <div class="online-player-status">${p.level} • ${p.status === 'online' ? '🟢 Online' : '🟡 In-Game'}</div>
      </div>
      <div class="online-player-actions">
        <button class="btn btn-sm btn-primary" onclick="openInviteModal('${p.username}')">🎮 Invite</button>
      </div>
    </div>
  `).join('');

  // Also populate friends section
  const friendsList = document.getElementById('friendsList');
  if (friendsList) {
    friendsList.innerHTML = ONLINE_PLAYERS.map(p => `
      <div class="online-player-item">
        <div class="online-player-avatar" style="background:${p.gradient}">
          ${p.avatar}
          <span class="status-ring" style="background:${p.status === 'online' ? 'var(--success)' : 'var(--warning)'}"></span>
        </div>
        <div class="online-player-info">
          <div class="online-player-name">${p.username}</div>
          <div class="online-player-status">${p.level} • ${p.status}</div>
        </div>
        <div class="online-player-actions">
          <button class="btn btn-sm btn-primary" onclick="openInviteModal('${p.username}')">🎮 Invite</button>
          <button class="btn btn-sm btn-ghost" onclick="Toast.info('Viewing ${p.username}\\'s profile')">👤</button>
        </div>
      </div>
    `).join('');
  }
}

/* ─── Games ─── */
function renderGames() {
  const container = document.getElementById('gamesGrid');
  if (!container) return;

  container.innerHTML = GAME_TYPES.map(g => `
    <div class="quick-play-card" style="padding:0;overflow:hidden">
      <div style="height:100px;background:${g.gradient};display:flex;align-items:center;justify-content:center">
        <span style="font-size:2.5rem">${g.emoji}</span>
      </div>
      <div style="padding:16px">
        <h4>${g.name}</h4>
        <div class="game-meta">${g.players} Players • ${g.duration}</div>
        <div style="display:flex;gap:6px;margin-top:12px">
          <a href="${g.url}" class="btn btn-sm btn-primary" style="flex:1" target="_blank">🎮 Play</a>
          <button class="btn btn-sm btn-ghost" onclick="openSetupGameModal('${g.id}')">⚙ Setup</button>
        </div>
      </div>
    </div>
  `).join('');
}

/* ─── My Matches ─── */
function renderMyMatches() {
  // Invites
  const invitesList = document.getElementById('invitesList');
  if (invitesList) {
    invitesList.innerHTML = INVITED_MATCHES.map(m => {
      const game = GAME_TYPES.find(g => g.id === m.game);
      return `
        <div class="invite-card" style="margin-bottom:12px">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
            <span style="font-size:2rem">${game?.emoji || '🎮'}</span>
            <div style="flex:1">
              <div style="font-weight:700">${game?.name || m.game}</div>
              <div style="font-size:0.8rem;color:var(--text-muted)">Invited by <b>${m.from}</b></div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">
            <div style="text-align:center;padding:8px;background:var(--bg-glass);border-radius:var(--radius-sm)">
              <div style="font-weight:700">🪙 ${m.entryFee || 'Free'}</div>
              <div style="font-size:0.68rem;color:var(--text-muted)">ENTRY FEE</div>
            </div>
            <div style="text-align:center;padding:8px;background:var(--bg-glass);border-radius:var(--radius-sm)">
              <div style="font-weight:700">🏆 ${m.prize || 'Fun'}</div>
              <div style="font-size:0.68rem;color:var(--text-muted)">PRIZE</div>
            </div>
            <div style="text-align:center;padding:8px;background:var(--bg-glass);border-radius:var(--radius-sm)">
              <div style="font-weight:700">${m.rounds}</div>
              <div style="font-size:0.68rem;color:var(--text-muted)">ROUNDS</div>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-sm btn-success" style="flex:1" onclick="Toast.success('Joined ${game?.name} match!');this.closest('.invite-card').remove()">✓ Join Match</button>
            <button class="btn btn-sm btn-danger" onclick="Toast.info('Declined');this.closest('.invite-card').remove()">✕ Decline</button>
          </div>
        </div>
      `;
    }).join('');
  }

  // Active matches
  const activeList = document.getElementById('activeMatchesList');
  if (activeList) {
    activeList.innerHTML = `
      <div class="invite-card" style="border-color:var(--warning)">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
          <span style="font-size:1.5rem">❌⭕</span>
          <div style="flex:1">
            <div style="font-weight:700">Tic Tac Toe vs ShadowKing</div>
            <div style="font-size:0.8rem;color:var(--warning)">🟡 In Progress — Round 2/3</div>
          </div>
          <a href="/games/tictactoe.html" class="btn btn-sm btn-warning" target="_blank">▶ Resume</a>
        </div>
      </div>
    `;
  }
}

/* ─── Wallet ─── */
function renderWallet() {
  const walletAmount = document.getElementById('walletAmount');
  if (walletAmount) walletAmount.textContent = '🪙 ' + PLAYER_PROFILE.coins.toLocaleString();

  const txBody = document.getElementById('playerTxBody');
  if (txBody) {
    const typeColors = { purchase: 'badge-success', credit: 'badge-info', debit: 'badge-danger', reward: 'badge-warning' };
    txBody.innerHTML = PLAYER_TRANSACTIONS.map(t => `
      <tr>
        <td>${t.desc}</td>
        <td><span class="badge ${typeColors[t.type]}">${t.type}</span></td>
        <td style="font-weight:700;color:${t.amount.startsWith('+') ? 'var(--success)' : 'var(--danger)'}">${t.amount} 🪙</td>
        <td>${t.method}</td>
        <td class="text-muted text-sm">${t.date}</td>
      </tr>
    `).join('');
  }
}

/* ─── History ─── */
function renderHistory() {
  const histBody = document.getElementById('playerHistBody');
  if (!histBody) return;

  histBody.innerHTML = PLAYER_MATCHES.map(m => {
    const game = GAME_TYPES.find(g => g.id === m.game);
    const resultBadge = m.result === 'win' ? 'badge-success' : m.result === 'loss' ? 'badge-danger' : 'badge-warning';
    return `
      <tr>
        <td>${game?.emoji || '🎮'} ${game?.name || m.game}</td>
        <td>${m.opponent}</td>
        <td><span class="badge ${resultBadge}">${m.result}</span></td>
        <td style="font-weight:700;color:${m.coins.startsWith('+') ? 'var(--success)' : m.coins.startsWith('-') ? 'var(--danger)' : 'var(--text-muted)'}">${m.coins} 🪙</td>
        <td><span class="badge badge-neutral">${m.type}</span></td>
        <td class="text-muted text-sm">${m.date}</td>
      </tr>
    `;
  }).join('');
}

/* ─── Settings ─── */
function renderPlayerSettings() {
  const mode = localStorage.getItem('ghMode') || 'dark';
  const themeSelect = document.getElementById('playerThemeMode');
  if (themeSelect) themeSelect.value = mode;
}

function showPlayerSettingsTab(tabId, btn) {
  document.querySelectorAll('.player-settings-tab').forEach(t => t.style.display = 'none');
  document.querySelectorAll('.settings-nav-item').forEach(n => n.classList.remove('active'));
  const tab = document.getElementById('ptab-' + tabId);
  if (tab) tab.style.display = 'block';
  if (btn) btn.classList.add('active');
}

/* ─── Invite Modal ─── */
function openInviteModal(playerName) {
  const modal = document.getElementById('inviteModal');
  if (!modal) return;
  document.getElementById('invitePlayerName').textContent = playerName;
  modal.classList.add('active');
}

function closeInviteModal() {
  document.getElementById('inviteModal')?.classList.remove('active');
}

function sendGameInvite(event) {
  event.preventDefault();
  const playerName = document.getElementById('invitePlayerName').textContent;
  const game = document.getElementById('inviteGameType');
  const gameName = game.options[game.selectedIndex].text;
  Toast.success(`Game invite sent to ${playerName} for ${gameName}!`);
  closeInviteModal();
}

/* ─── Setup Game Modal ─── */
function openSetupGameModal(gameId) {
  const game = GAME_TYPES.find(g => g.id === gameId);
  if (!game) return;
  
  const modal = document.getElementById('setupGameModal');
  if (!modal) return;

  document.getElementById('setupGameName').textContent = game.emoji + ' ' + game.name;
  document.getElementById('setupGameId').value = gameId;
  modal.classList.add('active');
}

function closeSetupGameModal() {
  document.getElementById('setupGameModal')?.classList.remove('active');
}

function handleSetupGame(event) {
  event.preventDefault();
  const gameId = document.getElementById('setupGameId').value;
  const game = GAME_TYPES.find(g => g.id === gameId);
  const mode = document.getElementById('setupMode').value;
  const entryFee = document.getElementById('setupEntryFee').value;

  if (mode === 'coin' && entryFee > 0) {
    Toast.success(`Room created for ${game?.name}! Entry fee: ${entryFee} coins. Share code: GH-${Math.random().toString(36).substr(2,6).toUpperCase()}`);
  } else {
    Toast.success(`Room created for ${game?.name}! Free match. Share code: GH-${Math.random().toString(36).substr(2,6).toUpperCase()}`);
  }
  closeSetupGameModal();
}

function buyCoinPack(amount, price) {
  Toast.success(`Purchased ${amount} coins for Rs. ${price}!`);
  PLAYER_PROFILE.coins += amount;
  renderDashboard();
  renderWallet();
  document.getElementById('sidebarCoins').textContent = '🪙 ' + PLAYER_PROFILE.coins.toLocaleString();
}

/* ─── Auto Init ─── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPlayerDashboard);
} else {
  initPlayerDashboard();
}
