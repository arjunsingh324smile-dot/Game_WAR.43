# Game Hub — Premium Multiplayer Platform

**Game Hub** by UPENDRA LABS is a high-performance, browser-only multiplayer game platform featuring Tic Tac Toe, Snake & Ladder, and Ludo. It emphasizes premium aesthetics (Glassmorphism, Neon/Dark/Light modes), server-authoritative real-time gameplay via Socket.IO, and a comprehensive coin-based virtual economy.

## Features

- **Premium Design System**: Fully responsive UI with 3 dynamic screen modes and 5 visual board themes (Classic, Wooden, Neon, Ocean, Royal).
- **Three Core Games**:
  - **Tic Tac Toe**: 2P Local, AI (Minimax 3 difficulties), Online Multiplayer.
  - **Snake & Ladder**: 100-square canvas board, 2P Local, AI, Online Multiplayer.
  - **Ludo**: 4-player canvas board, robust game rules, AI (Heuristic), Online Multiplayer.
- **Coin Real-Time Economy**: 1 Coin = 1 NPR. Includes sign-up bonus (100 coins), rooms with entry fees, prize distribution, commission deduction, and admin-approved withdrawals.
- **Role-Based Workflows**:
  - **Guest**: View games, rules, terms, play free local/AI demos.
  - **User**: View dashboard, manage wallet, create/join online rooms.
  - **Admin**: Dashboard with KPI stats, user management, transaction reviews, live game monitoring, game configs, and coin generation.
- **Server-Authoritative Matchmaking**: Rooms, secure game state broadcast, and automated coin transfers on game end.
- **Rich User Experience**: Web Audio API synthesized sound effects, smooth canvas animations, full-screen support, and toast notifications.

## Project Structure

```text
📁 admin/        # Admin UI modules (Dashboard, Users, Economy, etc.)
📁 config/       # Server configuration (DB, Socket)
📁 controllers/  # Express REST API handlers
📁 games/        # Client game UI and canvas logic (TicTacToe, Snake, Ludo)
📁 middleware/   # API auth, rate limiting, validation
📁 models/       # Mongoose schemas (User, Wallet, Transaction, Room, Game)
📁 public/       # Static marketing pages, global CSS (main/theme), shared JS
📁 routes/       # Express route definitions
📁 sockets/      # Socket.IO handlers for each game
📁 user/         # User dashboard and wallet UI
```

## Tech Stack

- **Frontend**: HTML5, Vanilla JS (Canvas API, Web Audio API), CSS3 (CSS Variables, Flex/Grid). **No frameworks.**
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB (Mongoose).
- **Real-Time**: Socket.IO.
- **Security**: JWT authentication, bcrypt, express-rate-limit.

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB (Running locally on default port `27017` or configured via `MONGO_URI`)

### Installation & Run

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   A `.env` file is pre-configured for local development. By default:
   - `FRONTEND_ONLY_MODE=true` — if you don't have MongoDB running, the UI will still serve from port 5000 (though API features won't work).
   - If you have MongoDB, set `FRONTEND_ONLY_MODE=false`.

3. **Start the Server:**
   ```bash
   npm run dev
   ```
   > The server will start on `http://localhost:5000`.

### Testing Accounts
A "Quick Test Access" box on the login screen provides credentials for testing:
- **Admin**: `admin@test.com` / `admin123`
- **User**: `user@test.com` / `user123`

### Adding Custom Music
The SoundManager plays `.mp3` background music tracks. Add your actual audio files into the created directory:
`public/assets/sounds/music/` (e.g., `track1.mp3`, `track2.mp3`) to enable the selection in the game settings modal.

---
© 2026 UPENDRA LABS. All rights reserved.
