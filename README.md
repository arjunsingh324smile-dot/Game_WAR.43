# GAME WAR43

A full-stack multiplayer game platform by UPENDRA LABS featuring six browser-based games with real-time gameplay, a coin economy, and an admin panel.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-green) ![License](https://img.shields.io/badge/License-ISC-blue)

## Features

- Six multiplayer games: Tic Tac Toe, Snake & Ladder, Ludo, Chess, Rock Paper Scissors, Tiger & Goat
- Three game modes per game: Local 2P, AI opponent, Online multiplayer
- Real-time multiplayer via Socket.IO with server-authoritative state
- Coin-based virtual economy (1 Coin = 1 NPR)
- Three UI modes: Dark, Light, Neon
- Seven board themes: Classic, Wooden, Neon, Ocean, Royal, Midnight, Emerald
- Role-based access: Guest, User, Admin
- Admin panel with dashboards, user management, economy controls, and live monitoring
- Web Audio API sound effects and background music
- Responsive canvas rendering with fullscreen support

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, Vanilla JS (Canvas API, Web Audio API), CSS3 |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) |
| Real-Time | Socket.IO |
| Auth | JWT, bcrypt |
| Security | express-rate-limit, helmet, CORS |

## Project Structure

```text
admin/           Admin panel UI (dashboard, users, economy, transactions, config)
games/           Game UIs and canvas logic (6 games with CSS/JS each)
public/          Static pages (home, login, register, games, rules, terms), shared CSS/JS
server/          Backend application
  config/        Database, socket, payment configuration
  controllers/   Express REST API handlers
  middleware/    Auth, error handling, role authorization
  models/        Mongoose schemas (User, Wallet, Transaction, Room, Game, GameConfig)
  routes/        Express route definitions
  scripts/       Seed scripts
  sockets/       Socket.IO handlers per game
  utils/         Coin manager, game rules, validators
user/            User dashboard, wallet, room management UI
```

## Prerequisites

- Node.js v18+
- MongoDB running locally on port 27017 (or configured via `MONGO_URI`)

## Installation

```bash
git clone <repo-url>
cd game-war43
npm install
```

## Environment Variables

Create a `.env` file in the project root (see `.env.example`):

| Key | Default | Description |
|---|---|---|
| `PORT` | `5000` | Server port |
| `MONGO_URI` | `mongodb://localhost:27017/gamewar43` | MongoDB connection string |
| `JWT_SECRET` | `change-me-in-production` | Secret for JWT signing |
| `JWT_EXPIRES_IN` | `7d` | JWT token expiration |
| `FRONTEND_ONLY_MODE` | `false` | Serve UI without MongoDB (API features disabled) |
| `CLIENT_ORIGIN` | `*` | CORS allowed origin |
| `APP_BASE_URL` | `http://localhost:5000` | Base URL for invite links |
| `DEFAULT_COMMISSION_PERCENT` | `10` | Platform commission on prize pools |
| `API_RATE_LIMIT_MAX` | `300` | Global API rate limit per 15 min window |
| `NODE_ENV` | `development` | Environment mode |
| `FRAUD_HIGH_DEPOSIT_THRESHOLD` | `5000` | Fraud alert threshold for deposits |

## Running the App

```bash
# Development
npm run dev

# Production
npm start
```

Server starts at `http://localhost:5000`.

## Folder Architecture

| Archive | Contents |
|---|---|
| `backend.zip` | `server/`, `admin/`, `package.json`, `package-lock.json`, `.env.example` |
| `frontend.zip` | `games/`, `public/`, `user/` |

Both archives preserve internal folder structure and relative import paths.

## Games Overview

| Game | Modes | Description |
|---|---|---|
| Tic Tac Toe | Local 2P, AI (Easy/Medium/Hard), Online | 3x3 grid, minimax AI, server-validated online moves |
| Snake & Ladder | Local 2P, AI, Online | 100-square canvas board, boustrophedon numbering, dice animation |
| Ludo | Local 2-4P, AI, Online | 4-player canvas board, token capture, safe squares, home stretch |
| Chess | Local 2P, AI (3 levels), Online | Full rules including castling, en passant, promotion, timer |
| Rock Paper Scissors | Local 2P, AI (4 levels), Online | Best-of-N rounds, simultaneous reveal |
| Tiger & Goat | Local 2P, AI (3 levels), Online | Bagh Chal board, placement + movement phases, capture mechanics |

## Economy Rules

1. 1 Coin = 1 NPR. All balances stored as integers.
2. New users receive 100 coins on registration (signup bonus).
3. Room entry fee is deducted from wallet when a player joins the room.
4. Prize pool = sum of all entry fees from players in the room.
5. Winner receives prize pool minus platform commission (default 10%).
6. Commission is configurable per game via admin panel.
7. On draw, entry fees are refunded to all players.
8. On forfeit/disconnect, entry fees are refunded.
9. Withdrawals require admin approval (pending -> approved/rejected).
10. Admin can generate coins for any user, logged as a deposit transaction.

## Admin Panel

### Dashboard
KPI stats: total users, active rooms, total coin supply, pending withdrawals.

### User Management
Paginated user list, searchable by name/email. Per-user actions: view balance, transaction history, active rooms, ban/unban.

### Economy Controls
View total coin supply, locked balances, transaction summaries. Update global commission percentage.

### Transaction Reviews
List all transactions. Approve or reject pending withdrawals.

### Game Configuration
Per-game settings: enable/disable, min/max entry fee, AI toggle, local/online mode toggles. Changes apply to new rooms only.

### Live Monitoring
Active rooms list with game type, players, status, entry fee, elapsed time. Admin can force-end a room (triggers refund).

## Security Notes

- All API routes behind JWT authentication (except register/login and public pages).
- Socket connections validate JWT on handshake; blocked users are rejected.
- Login endpoint rate-limited to 10 requests per 15 minutes.
- Withdrawal endpoint rate-limited to 5 requests per hour.
- Global API rate limit: 300 requests per 15-minute window.
- Passwords hashed with bcrypt (salt rounds = 10).
- Helmet middleware for HTTP security headers.
- Input validation on all POST endpoints.
- No floating-point arithmetic for coin balances.

## License

ISC &mdash; &copy; 2026 UPENDRA LABS. All rights reserved.
