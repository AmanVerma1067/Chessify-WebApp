# ♟️ Chessify AI - Web Chess Application

A full-featured web-based chess application built with **Next.js (React)** on the frontend, a browser-based **Stockfish.js** engine (**Ami**) with optional **Flask + Stockfish / Minimax** fallback, and a dedicated **Node.js + Socket.IO** server for real-time multiplayer. Play against Ami or challenge a friend online with live spectator support.

---

## 🌐 Live Demo

- **Frontend:** [chessify.aman1067.xyz](https://chessify-web-app.vercel.app/)
- **PvP Backend (Node):** [https://chess-pvp-qhw7.onrender.com](https://chess-pvp-qhw7.onrender.com)
- **AI Backend (Flask, optional fallback — currently suspended):** [https://chess-backend-tvdo.onrender.com](https://chess-backend-tvdo.onrender.com)

---

## 🚀 Features

### 🤖 AI Mode (Ami)
- Play White against **Ami**, a friendly chess opponent with a custom avatar and **Chat with Ami** commentary
- Primary engine runs directly in the browser via a lazy, single-threaded **Stockfish.js 19.0.2 Lite Single** Web Worker (no backend or external API needed for normal play)
- Bounded, natural presentation pacing (**0.6–2.2s**, scaled down under 45s and skipped at ≤15s remaining) with immediate calculation and full cancellation on undo, reset, resign, timeout, or navigation
- Rule-based contextual commentary covering opening, middlegame, endgame, captures, en passant, castling, check, promotion, material swings, and game results
- Interactive **Reveal strength** disclosure displaying the configured UCI limit (`UCI_Elo 1320/1700/2000`, `depth 7`, max `350 ms`) with an honest note that it is a configured setting rather than an independently calibrated human-equivalent rating
- Optional Flask fallback (`POST /api/chess` → `POST /get_bot_move`): PGN opening book (first 10 full moves) → lazy native **Stockfish 17.1** (`UCI_Elo 1320/1700/2000`, `depth 7`, `350 ms`) → custom Python alpha-beta **Minimax** (`depth 2`, `600 ms` budget)
- If all engines are unavailable, the AI clock pauses cleanly and offers an explicit **Retry** button (no random move fallbacks)
- Undo restores the full `chess.js` move stack (preserving threefold repetition / 50-move history) and both player clocks

### Practice with Ami

Choose **Easy** (1320), **Balanced** (1700, default) or **Challenge** (2000). Chessify remembers this setting locally. Changing it leaves the board and clocks alone. A move already in progress finishes at its original setting.

For deliberate practice, try Rapid 15+10. Give yourself time to calculate before asking **Coach** for a hint. The first hint gives a direction, the second identifies a piece and the third shows a move and arrow. Coach starts off. After a game with moves, select **Review Game**, jump to a mistake and use **Retry position** to find a better move without changing the game.

[How review and coaching work](Frontend/README.md#practice-architecture) · Both run locally and are unavailable in multiplayer.

### 👥 Player vs Player Mode
- Create a Rapid 10+0 room and share the invite link or six-character room code — no account needed
- Creator holds White, the second player holds Black, and later visitors join automatically as live spectators
- Server-authoritative move validation, clocks, results, and versioned snapshots using `chess.js`
- Private 256-bit per-room reconnect tokens stored in `sessionStorage` so refreshing the same browser tab restores your seat
- Real-time move sync, acknowledged actions, and live player + spectator chat (rate-limited, last 100 messages retained)
- Opponent disconnect banner — clocks keep running through disconnects; if both players are missing for 90 seconds the game is abandoned unless a clock expires first
- Live spectator count and full room status screens (connecting, waiting, reconnecting, failed with retry)

### 🎮 General
- Restored navy-blue chessboard-tiled homepage, friend lobby, and waiting room
- Drag-and-drop and click-to-move piece interaction with tap/touch support on mobile
- Default **Classic Green** (`#BBF7D0` / `#15803D`) chessboard plus persistent **Ocean Blue**, **Walnut**, and **Slate** themes (`chessify.boardTheme`) — switching themes never resets gameplay or room state
- Synthesized Web Audio sound effects (warm wooden move/capture/castle sounds, check chime, and distinct victory, draw, and defeat endgame sounds) with persistent mute toggle (`chessify.soundMuted`) and strict deduplication (no historical sounds on join/reconnect)
- Distinct quiet-move dots, capture/en passant rings, selected square overlay, last-move wash, and static check indicator
- Accessible pawn promotion dialog (all 4 choices, focus trap, Escape cancel) and non-blocking game-result popup
- Material advantage indicator and algebraic move history with active-ply highlight
- Game timers — Blitz (5+0), Rapid (10+0 default or 15+10), Unlimited (AI mode); Rapid 10+0 (PvP mode)
- Flip board (AI), undo (AI), resign, and new game controls with confirmation dialogs
- Fully responsive across 360px, 390px, tablet, and desktop layouts with dark mode only and `prefers-reduced-motion` support

---

## 🧠 Tech Stack

### Frontend
- ⚛️ React 18 + Next.js 16.5.3 (App Router, Turbopack)
- ♟️ [`chess.js`](https://github.com/jhlywa/chess.js) 1.4.0 for board state and move validation
- ⚙️ Stockfish.js 19.0.2 Lite Single WASM (dedicated Web Worker, no CDN or COOP/COEP required)
- 🔌 [`socket.io-client`](https://socket.io/) 4.8.3 for real-time PvP communication
- 🎨 Tailwind CSS + shadcn/ui components
- 🎞️ Framer Motion for subtle animations
- 🖱️ react-dnd (HTML5 + Touch backends) for drag-and-drop
- 🔊 Web Audio API for synthesized chess sound effects

### AI Backend (Flask, Optional Fallback)
- 🐍 Flask (Python 3.10+)
- ♟️ [`python-chess`](https://github.com/niklasf/python-chess) for move generation and board logic
- ⚙️ Native Stockfish 17.1 (`UCI_LimitStrength=True`, `UCI_Elo=1320/1700/2000`, `depth=7`, `time=0.35s`)
- 📘 PGN opening book (`assets/openings.pgn`)
- 🧠 Custom alpha-beta Minimax fallback (iterative deepening, check-aware quiescence, bounded cache; `depth=2` / `600 ms` in Flask, default `depth=3`)
- 🔁 RESTful API (`POST /get_bot_move`) with strict FEN/history validation
- 🔓 CORS enabled

### PvP Backend (Node.js)
- 🟩 Node.js 22 + Express
- 🔌 Socket.IO for WebSocket room management and acknowledged actions
- ♟️ [`chess.js`](https://github.com/jhlywa/chess.js) for server-side move validation and authoritative clocks
- 🏠 In-memory room architecture (players + spectators per game, UUID game IDs)
- 🗄️ Optional PostgreSQL analytics store (`PERSIST_GAMES=true`)

---

## 📂 Folder Structure

```
/Chessify-WebApp
├── Chess-AI/                    # Optional Flask AI fallback + Pygame GUI
│   ├── main.py                  # Flask app + /get_bot_move endpoint
│   ├── chess_gui.py             # Standalone Pygame desktop GUI
│   ├── bot/
│   │   ├── minimax.py           # Alpha-beta Minimax with quiescence search
│   │   ├── evaluation.py        # Board evaluation logic
│   │   ├── stockfish_bot.py     # Lazy native Stockfish 17.1 wrapper
│   │   └── opening_book.py      # PGN opening book reader
│   ├── assets/
│   │   ├── openings.pgn         # Opening book data
│   │   ├── images/              # GUI piece assets
│   │   └── screenshots/         # GUI screenshots
│   ├── stockfish/               # Native Stockfish source, license & binary
│   ├── tests/                   # Python unittest suite
│   ├── .env.example
│   ├── requirements.txt
│   └── render.yaml
│
├── Chess-PvP/                   # Node.js real-time multiplayer server
│   ├── server.js                # Express + Socket.IO handlers
│   ├── room.js                  # Authoritative room, clock & seat state
│   ├── db.js                    # Optional ordered PostgreSQL event client
│   ├── schema.sql               # SQL schema + analytical queries
│   ├── test/                    # Room, socket & DB test suite
│   ├── .env.example
│   └── package.json
│
├── Frontend/                    # Next.js 16 app
│   ├── app/
│   │   ├── layout.tsx           # Root layout, dark theme & metadata
│   │   ├── globals.css          # Design tokens, board themes & backdrops
│   │   ├── page.tsx             # Navy tiled homepage + lobby + AI entry
│   │   └── game/[gameId]/       # Dynamic PvP game room route
│   ├── pages/api/chess.ts       # Bounded proxy to optional Flask fallback
│   ├── components/
│   │   ├── chess-game.tsx       # Root game shell & DnD provider
│   │   ├── review.tsx           # Evaluation graph, navigation and retry board
│   │   ├── coach-board.tsx      # Optional AI feedback and hints
│   │   ├── game-context.tsx     # GameProvider exposing GameContextValue
│   │   ├── chessboard.tsx       # Aspect-square ARIA board renderer
│   │   ├── square.tsx           # Drop targets & quiet/capture/check markers
│   │   ├── chess-piece.tsx      # Draggable PNG piece assets
│   │   ├── board-theme.tsx      # Persistent board theme selector
│   │   ├── player-avatars.tsx   # Ami/You avatars & Reveal strength popover
│   │   ├── material-display.tsx # Compact player bar with single clock
│   │   ├── sound-effects.tsx    # Deduplicated sounds & mute button
│   │   ├── right-panel.tsx      # Moves / Chat with Ami / Controls tabs
│   │   ├── bot-chat.tsx         # Ami contextual commentary + PvP chat
│   │   ├── move-history.tsx     # Algebraic notation history
│   │   ├── game-controls.tsx    # Undo, flip, new game, resign dialogs
│   │   ├── promotion-dialog.tsx # Accessible 4-piece promotion modal
│   │   ├── game-status-popup.tsx# Non-blocking game-over popup
│   │   ├── room-status.tsx      # Waiting/connecting/reconnecting/failed card
│   │   ├── navbar.tsx           # Header, time control, sound & theme controls
│   │   └── footer.tsx           # Credits & Stockfish license link
│   ├── hooks/
│   │   ├── use-ai-match.ts      # AI lifecycle, pacing & cancellation
│   │   ├── use-game-clock.ts    # Display clock synced to deadlines
│   │   ├── use-room.ts          # Single-session Socket.IO room hook
│   │   └── use-media-query.tsx
│   ├── lib/
│   │   ├── chess/game.ts        # Pure chess transitions, replay & results
│   │   ├── engine/              # Worker, request fallback & pacing helpers
│   │   ├── bot-messages.ts      # Rule-based Ami commentary templates
│   │   ├── sound.ts             # Synthesized Web Audio sound utility
│   │   └── pvpSocket.ts         # Socket.IO client & session token helper
│   ├── public/
│   │   ├── pieces/              # 12 preserved PNG piece assets
│   │   ├── engine/19.0.2/       # Hash-verified Stockfish WASM worker
│   │   └── stockfish-notice.txt # GPLv3 attribution & corresponding source
│   ├── scripts/prepare-engine.mjs
│   ├── tests/                   # Node unit tests
│   ├── e2e/                     # Playwright Chromium tests
│   ├── .env.example
│   └── package.json
│
└── README.md
```

---

## 🔌 API & Socket.IO Reference

### AI Fallback Proxy (`POST /api/chess` → Flask `POST /get_bot_move`)

**Request**
```json
{
  "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
  "difficulty": "Balanced",
  "moves": ["e2e4"]
}
```
`difficulty` accepts Easy, Balanced (default) or Challenge. Unknown values return HTTP 400.

`moves` (optional ordered UCI list from the starting position) preserves repetition history.

**Response (`200 OK`)**
```json
{
  "move": "e7e5",
  "new_fen": "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2",
  "source": "stockfish"
}
```
`source` is `"book"`, `"stockfish"`, or `"minimax"`. Errors return `{ "error": { "code": "..." } }` with `400` (invalid position), `422` (game over), or `503` (engine unavailable).

### PvP Backend — Socket.IO Events

Every client event sends a single payload object and uses an acknowledgement callback. See [Chess-PvP/README.md](Chess-PvP/README.md) for the complete protocol contract.

| Direction | Event | Payload | Response / Description |
|---|---|---|---|
| Client → Server | `create-room` | `{ token }` | Returns `{ roomId }` (6-char code) with White reserved |
| Client → Server | `join-room` | `{ roomId, token }` | Returns `{ role, state, messages }` |
| Client → Server | `sync-game` | `{ roomId }` | Returns `{ role, state, messages }` |
| Client → Server | `move` | `{ roomId, gameId, revision, from, to, promotion? }` | Returns `{ ok: true, revision }` or `{ error, state? }` |
| Client → Server | `resign` | `{ roomId, gameId, revision }` | Returns `{ ok: true, revision }` or `{ error, state? }` |
| Client → Server | `chat` | `{ roomId, text }` | Returns `{ ok: true }` or `{ error }` (1–500 chars) |
| Server → Client | `game-state` | Snapshot | Full authoritative state (`fen`, `moves`, `times`, `result`, `connected`, `spectatorCount`, `revision`) |
| Server → Client | `chat-received` | `{ id, text, color, timestamp }` | Broadcast including sender |
| Server → Client | `room-closed` | Reason string | Expiration or session replacement |

---

## 🧪 Running Locally

Use **Node.js 22+** with `npm`, and Python 3 for the optional Flask service.

### PvP Server
```bash
cd Chess-PvP
npm ci
npm start
# Runs on http://localhost:3001 (in-memory by default)
```

> **Optional Persistence (PostgreSQL):**
> Apply [`Chess-PvP/schema.sql`](Chess-PvP/schema.sql) to a Postgres database and run:
> ```bash
> PERSIST_GAMES=true DATABASE_URL="postgresql://user:password@localhost:5432/chessify" npm start
> ```
> If `PERSIST_GAMES` is unset or `false`, the server runs completely in memory.

### Frontend
```bash
cd Frontend
npm ci
# Copy values from Frontend/.env.example into .env.local as needed:
# NEXT_PUBLIC_PVP_URL=http://localhost:3001
# FLASK_URL=http://127.0.0.1:5000   # optional; omit if Flask is not running
npm run dev
# Runs on http://localhost:3000
```

### Optional AI Backend (Flask)
```bash
cd Chess-AI
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python main.py
# Runs on http://127.0.0.1:5000
```
Set `STOCKFISH_PATH` if the bundled Linux x86-64 binary is unsuitable for your platform.

---

## 🗄️ Optional Game-Event Data Model

If PostgreSQL persistence is enabled (`PERSIST_GAMES=true`), [`Chess-PvP/schema.sql`](Chess-PvP/schema.sql) records PvP games in the background for analytics only (it does not restore in-memory rooms after a server restart or affect gameplay):
- **`games`**: Mutable state row tracking `game_id` (UUID), `time_control`, `result`, `termination_reason`, and timestamps.
- **`moves`**: Append-only event table capturing every ply (composite PK on `game_id, ply_number`, `san`, `fen_after`, `moved_at`, and mover's `time_remaining_ms`).
- **Analytical Queries**: Includes reference SQL queries for average game duration by time control, popular openings across the first 3 plies, win rate by piece color, and move-by-move time pressure analysis using `LAG()`.

---

## ✅ Verification

```bash
# Python backend & Minimax tests
(cd Chess-AI && python -m unittest discover -s tests -v)

# Multiplayer room, socket & DB tests
(cd Chess-PvP && npm test)

# Frontend checks & Playwright Chromium tests
cd Frontend
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e            # add TEST_FLASK=1 to include live Flask fallback
```

Historical baseline on `main` (`dfb5ef3`):
- **Frontend:** `tsc` passed, `eslint` passed, **14/14** unit tests passed (`game`, `engine`, `pacing`, `bot-messages`), Next.js 16.5.3 production build passed, `next dev` hydration check 0 errors.
- **Playwright Chromium:** **18 passed, 1 skipped** (`TEST_FLASK` unset), covering Stockfish WASM, retries/cancellation, mobile touch at `360px`/`390px`, tablet `768px`, desktop `1280px`, board themes, sound mute persistence, Ami **Reveal strength**, **Chat with Ami**, reconnect recovery, spectators, promotion, and resignation.
- **Backend tests:** **8/8** Python tests (including native Stockfish 17.1 and concurrent Flask requests) and **10/10** multiplayer tests (including temporary PostgreSQL 18.1) passed.
- **Remaining unverified environments:** Real physical phones, Safari, Firefox, the standalone Python Pygame GUI, and live production URLs after deployment.

---

## 🔄 Deployment

Deploy **PvP Server** and **Frontend** from the matching `main` commit because the updated Socket.IO protocol is incompatible with earlier deployments.

### PvP Server — Render (Node)
- **Root Directory:** `Chess-PvP`
- **Runtime:** Node.js 22 · **Instances:** `1` (rooms are in memory)
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Environment variables:** `HOST=0.0.0.0` (`PORT` provided by Render), `PERSIST_GAMES=false` (omit `DATABASE_URL` unless enabling Postgres)

### Frontend — Vercel
- **Root Directory:** `Frontend` · **Framework:** Next.js · **Node.js:** `22.x`
- **Install Command:** `npm ci --include=dev` (needed so `prebuild` copies Stockfish WASM assets)
- **Build Command:** `npm run build` · **Output Directory:** Next.js default
- **Environment variables:**
  ```env
  NEXT_PUBLIC_PVP_URL=https://chess-pvp-qhw7.onrender.com
  ```
- Set `NEXT_PUBLIC_PVP_URL` **before building** (and redeploy if you add it after a build). Remove any legacy `pnpm` overrides. Leave `FLASK_URL` unset while Flask stays suspended.

### Optional AI Backend — Render (Python, keep suspended unless needed)
- **Root Directory:** `Chess-AI` · **Runtime:** Python
- **Build Command:** `pip install -r requirements.txt && chmod +x stockfish/stockfish-ubuntu-x86-64` *(note: `Chess-AI/render.yaml` only runs `chmod`, so install `requirements.txt` explicitly in Render)*
- **Start Command:** `gunicorn main:app --bind 0.0.0.0:$PORT`
- If reactivated, set server-only `FLASK_URL=https://chess-backend-tvdo.onrender.com` in Vercel.

### Known Non-Blocking Notes
- React 18 emits a deprecation warning under Next.js 16 (review React 19 upgrade separately).
- Active PvP rooms live in memory and are lost on backend restart.
- The configured difficulty only affects Stockfish. The opening book and fixed-budget Minimax ignore it.
- Next.js 16.5.3 `next dev` auto-generates an untracked `Frontend/AGENTS.md` file locally.

---

## 🐞 Troubleshooting

- **Room creation fails on live site** — verify `NEXT_PUBLIC_PVP_URL` is set in Vercel **before** building and redeploy; confirm `chess-pvp` is Live on Render.
- **Room creation fails locally** — local dev defaults to `http://localhost:3001`, so run `npm start` inside `Chess-PvP` alongside `next dev`.
- **Stockfish WASM fails to load** — ensure `npm ci --include=dev` ran so `prebuild` populated `Frontend/public/engine/19.0.2/` and that `.wasm` is served as `application/wasm`.
- **Stockfish native binary crashed (optional Flask)** — ensure `STOCKFISH_PATH` or `Chess-AI/stockfish/` matches the host CPU/OS architecture.
- **Moves not syncing in PvP** — check browser console for WSS/socket errors and confirm both Render and Vercel are running the matching `main` revision.

---

## ✨ Future Improvements

- Opening recognition, PGN import and long-term learning statistics
- Random matchmaking (play vs stranger)
- Save and replay games (PGN export)
- Player usernames and profiles

---

## 👨‍💻 Author

**Aman Verma**
- GitHub: [@AmanVerma1067](https://github.com/AmanVerma1067)
- LinkedIn: [linkedin.com/in/amanverma1067](https://linkedin.com/in/amanverma1067)

---

## 📜 License

MIT License (Chessify application code). Stockfish and Stockfish.js are separately licensed under **GPLv3** — see [browser attribution and corresponding source](Frontend/public/stockfish-notice.txt), [native license](Chess-AI/stockfish/Copying.txt), and [native source](Chess-AI/stockfish/src).
