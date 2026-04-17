# GAME WAR43 — Tester Accounts & Test Scripts

## Server Connection

| Parameter | Value |
|---|---|
| Base URL | `http://localhost:5000` |
| Socket URL | `http://localhost:5000` (Socket.IO auto-path) |
| MongoDB | `mongodb://localhost:27017/gamewar43` |

## Admin Accounts (3)

| Role | Email | Password | Notes |
|---|---|---|---|
| Super Admin | superadmin@war43.test | Admin@9001 | Full access, coin gen |
| Economy Admin | ecoadmin@war43.test | Eco@9002 | Wallet & txn only |
| Monitor Admin | monitor@war43.test | Mon@9003 | Read-only + force-end |

## Player Accounts (10)

| # | Name | Email | Password | Starting Coins |
|---|---|---|---|---|
| 1 | Arjun Thapa | arjun@war43.test | Play@1001 | 500 |
| 2 | Sita Rai | sita@war43.test | Play@1002 | 500 |
| 3 | Bikash Gurung | bikash@war43.test | Play@1003 | 200 |
| 4 | Priya Shrestha | priya@war43.test | Play@1004 | 1000 |
| 5 | Rajan Tamang | rajan@war43.test | Play@1005 | 50 |
| 6 | Anita Magar | anita@war43.test | Play@1006 | 300 |
| 7 | Deepak KC | deepak@war43.test | Play@1007 | 750 |
| 8 | Kamala Limbu | kamala@war43.test | Play@1008 | 150 |
| 9 | Suresh Pandey | suresh@war43.test | Play@1009 | 0 |
| 10 | Nisha Bhatt | nisha@war43.test | Play@1010 | 2000 |

## Seed Script

Location: `server/scripts/seed-testers.js`

```bash
node server/scripts/seed-testers.js
```

The script:
- Connects to MongoDB via `MONGO_URI` from `.env`
- Creates all 13 accounts (skips if email already exists)
- Hashes passwords with bcrypt (saltRounds = 10)
- Seeds wallets with the starting coin amounts listed above
- Logs created/skipped for each account

## Test Scenarios

### 1. Login

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 1.1 | Admin login | POST `/api/auth/login` with `superadmin@war43.test` / `Admin@9001` | 200 with JWT token, role = admin |
| 1.2 | Player login | POST `/api/auth/login` with `arjun@war43.test` / `Play@1001` | 200 with JWT token, role = user |
| 1.3 | Wrong password | POST `/api/auth/login` with `arjun@war43.test` / `wrong` | 401 Invalid credentials |
| 1.4 | Rate limit | Send 11 login requests in 15 min | 429 Too many login attempts |
| 1.5 | Blocked user | Ban arjun, then login as arjun | 403 User account is blocked |

### 2. Room Create/Join

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 2.1 | Create TTT room | Socket emit `ttt:createRoom` with entryFee = 50 | Room created with code, invite link |
| 2.2 | Join by code | Socket emit `ttt:joinRoom` with roomCode | Joined, game active, both players see state |
| 2.3 | Join by invite | Socket emit `ttt:joinRoom` with inviteToken | Same as 2.2 |
| 2.4 | Room full | Third player tries to join 2-player room | Error: Room is full |
| 2.5 | Insufficient balance | Player 9 (0 coins) creates room with entryFee = 100 | Error on join: Insufficient balance |

### 3. Tic Tac Toe Gameplay

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 3.1 | Local 2P | Select local mode, alternate X/O clicks | Turns alternate, win/draw detected, board resets |
| 3.2 | AI Easy | Select AI Easy, play as X | AI makes random moves, beatable |
| 3.3 | AI Hard | Select AI Hard, play as X | AI never loses (minimax) |
| 3.4 | Online move | Player 1 clicks cell during their turn | Move broadcasts to opponent |
| 3.5 | Out-of-turn move | Player 2 clicks during Player 1 turn | Error: Not your turn |
| 3.6 | Win payout | Player wins online with 50 entry fee | Winner gets 90 coins (pool 100 - 10% commission) |

### 4. Snake & Ladder Gameplay

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 4.1 | Board render | Open snake game | 100 squares, 1 bottom-left, 100 top-right, boustrophedon |
| 4.2 | Snake hit | Token lands on snake head (e.g., 16) | Token slides to tail (6), snake sound plays |
| 4.3 | Ladder hit | Token lands on ladder base (e.g., 28) | Token climbs to top (84), ladder sound plays |
| 4.4 | Exact win | Token at 97, rolls 3 | Reaches 100, wins |
| 4.5 | Overshoot | Token at 97, rolls 5 | Stays at 97, turn passes |
| 4.6 | AI mode | Select AI, roll dice | AI rolls and moves after delay |

### 5. Ludo Gameplay

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 5.1 | Roll 6 to start | Roll 6 with token in home | Token enters start position |
| 5.2 | Capture | Token lands on opponent's non-safe square | Opponent token sent home, extra turn |
| 5.3 | Safe square | Token lands on safe square with opponent | No capture occurs |
| 5.4 | Home entry | Token near home column, roll exact number | Token enters home stretch |
| 5.5 | Exact finish | Token at homeStretch[4], roll 1 | Token finishes (position 5) |
| 5.6 | Over-roll home | Token at homeStretch[4], roll 3 | Cannot move that token |
| 5.7 | 4-player | Select 4 players, play | All 4 colors active, turns rotate |
| 5.8 | AI heuristic (hard) | Play against hard AI | AI prefers captures over random moves |

### 6. Coin Deduction

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 6.1 | Entry fee deducted | Arjun (500 coins) joins room with fee 50 | Wallet shows 450, entry_fee transaction logged |
| 6.2 | Insufficient funds | Rajan (50 coins) joins room with fee 100 | Error: Insufficient balance |
| 6.3 | Fee timing | Create room then join | Fee deducted on join, not on game start |

### 7. Win Payout

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 7.1 | Winner prize | 2 players, 50 fee each, player 1 wins | Pool = 100, commission = 10, winner gets 90 |
| 7.2 | Draw refund | TTT ends in draw | Both players refunded their entry fee |
| 7.3 | Transaction log | After win | prize transaction for winner, commission transaction logged |

### 8. Admin Coin Generation

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 8.1 | Add coins | POST `/api/admin/users/:userId/add-coins` with amount 500 | User wallet +500, deposit transaction logged |
| 8.2 | Invalid amount | Add 0 or negative coins | 400 error |
| 8.3 | Non-admin attempt | Player calls add-coins endpoint | 403 Forbidden |

### 9. Withdrawal Request + Approval

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 9.1 | Request withdrawal | POST `/api/wallet/withdraw` with amount 100 | Wallet balance -100, lockedBalance +100, pending transaction |
| 9.2 | Admin approves | PATCH `/api/admin/withdrawals/:id` with approve = true | Transaction completed, lockedBalance -100 |
| 9.3 | Admin rejects | PATCH `/api/admin/withdrawals/:id` with approve = false | Transaction rejected, balance +100, lockedBalance -100 |
| 9.4 | Rate limit | 6 withdrawal requests in 1 hour | 429 Too many withdrawal requests |

### 10. Force-End Room

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 10.1 | Admin force-end | POST `/api/admin/rooms/:roomId/force-end` | Room cancelled, all entry fees refunded |
| 10.2 | Already finished | Force-end a finished room | 400 Room already ended |
| 10.3 | Non-admin attempt | Player calls force-end | 403 Forbidden |

### 11. Ban User

| # | Scenario | Steps | Expected |
|---|---|---|---|
| 11.1 | Ban user | POST `/api/admin/users/:userId/block` | User isBlocked = true |
| 11.2 | Banned login | Banned user tries to login | 403 User account is blocked |
| 11.3 | Banned socket | Banned user opens socket | Connection rejected: Account is blocked |
| 11.4 | Unban | POST `/api/admin/users/:userId/unblock` | User can login again |
