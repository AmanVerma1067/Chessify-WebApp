# ♟️ Chessify Frontend

Chessify's web client is built with **Next.js 16 (App Router, Turbopack)**, featuring **Ami** (browser-powered Stockfish.js 19.0.2 Lite Single), real-time Socket.IO multiplayer, board themes, synthesized Web Audio sound effects, move history, chat, and responsive game controls.

## 🚀 Features

- 🧠 **Play vs Ami:** Single-threaded Stockfish.js 19.0.2 Lite Single Web Worker (`UCI_LimitStrength=true`, `UCI_Elo=1320/1700/2000`, `depth 7`, max `350 ms`; configured limit, not an independently measured rating) with bounded presentation pacing (0.6–2.2s), **Reveal strength** disclosure, and optional Flask proxy fallback (`POST /api/chess`)
- 💬 **Chat with Ami & PvP Chat:** Rule-based contextual commentary in AI mode and live player/spectator chat in PvP mode
- 🎨 **Board Themes:** Classic Green (`#BBF7D0` / `#15803D`, default), Ocean Blue, Walnut, and Slate persisted via `chessify.boardTheme`
- 🔊 **Sound Effects:** Synthesized Web Audio chess sounds (wooden move/capture/castle transients, check chime, and distinct victory, draw, and defeat endgame resolutions) with persistent mute toggle (`chessify.soundMuted`)
- 🎮 **Interactive Chessboard:** Tap, click, and drag-and-drop with legal-move dots, capture/en passant rings, promotion modal, and check indicator
- 📋 **Move History & Material:** Algebraic notation with active-ply highlight and live material advantage
- ⏱️ **Timers & Controls:** Blitz (5+0), Rapid (10+0 or 15+10), and Unlimited; flip board (AI), full-stack undo (AI), resign, and new game
- 🌑 **Dark Mode UI:** Restored navy chessboard-tiled homepage, friend lobby, and dark studio gameplay interface
- 📱 **Responsive:** Tested at 360px, 390px, tablet (768px), and desktop (1280px)

## Practice architecture

- **Competitive play** uses the existing play worker. The local key `ami-difficulty` holds Easy (1320), Balanced (1700, default), or Challenge (2000). Each turn snapshots the preset through browser search, proxy fallback and pacing. The worker validates advertised UCI controls and updates Elo between searches. Invalid stored values fall back to Balanced. An unsupported engine falls through to the backup chain. Book and Minimax have no Elo control.
- **Rapid 15+10** starts each player at 900 seconds. Legal moves earn ten seconds after the timeout check. Undo restores the pre-increment snapshot.
- **Analysis** creates a separate single-threaded worker only for an AI review or an opted-in human turn. It loads the same verified Stockfish Lite assets with strength limiting disabled. Each search stops at depth 10, 40,000 nodes or 220 ms, whichever comes first. Review runs serially and streams results. Cancellation terminates the worker. Analysis never calls Flask.
- **Classification** compares unrestricted and played-only (`searchmoves`) searches from the identical move history in the mover's perspective. Exact scores must agree with their own bestmove at a common depth of at least seven. Missing or contradictory evidence can produce Unclear. Losses of 60, 120 and 250 centipawns mark inaccuracies, mistakes and blunders. Forced moves and terminal draws or mates receive special handling. Mate outranks material, with no penalty for a different winning mate length. Retaining a large advantage after missing mate can still count as Good.
- **Review** shows the position before the selected move. Graph bars show the position after each move from White's perspective, clipped near five pawns. The retry board has its own game and selection and checks the exact suggested move including promotion. Other strong alternatives can exist. Leaving review discards the analysis. Short searches are estimates and offer no accuracy or performance rating.
- **Coach** uses legal board moves to check hints, knight forks and immediate mates. A hanging-piece note requires a legal capture in the played variation without a direct recapture. It does not establish that a sacrifice was unsound. New turns discard old hints. Room players and spectators never start either engine.

Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run test:e2e` with the sibling multiplayer dependencies installed. The last command builds production and uses Playwright Chromium. Optionally set `CHROMIUM_PATH` to a system Chromium, `SHOT_DIR` for practice screenshots and `TEST_FLASK=1` for the local Flask integration.

## 🛠️ Tech Stack

- **Next.js 16.5.3 (App Router)** + **React 18** + **TypeScript**
- **Tailwind CSS** + **shadcn/ui** + **Framer Motion**
- **`chess.js` 1.4.0** for game state and move validation
- **`react-dnd`** (HTML5 + Touch backends) for drag-and-drop
- **`socket.io-client` 4.8.3** for real-time multiplayer
- **Stockfish.js 19.0.2 Lite Single WASM** (`predev`/`prebuild` copies hash-verified assets to `public/engine/19.0.2/`)

## 📁 Project Structure

```plaintext
app/          # App Router pages, root layout & global styles
pages/api/    # Bounded proxy route to optional Flask fallback
components/   # Board, themes, Ami avatars, chat, dialogs & controls
hooks/        # AI match lifecycle, clocks, room session & media query
lib/          # chess.js transitions, engine worker/pacing, sound & chat rules
public/       # Piece PNGs, Stockfish WASM assets & GPLv3 notice
scripts/      # Engine asset preparation script
tests/        # Node unit tests
e2e/          # Playwright Chromium tests
```

## ⚙️ Setup

```bash
cd Frontend
npm ci
# Optional .env.local (see .env.example):
# NEXT_PUBLIC_PVP_URL=http://localhost:3001
# FLASK_URL=http://127.0.0.1:5000
npm run dev
```

- `NEXT_PUBLIC_PVP_URL` defaults to `http://localhost:3001` only in `next dev`; set it **before building** for production.
- `FLASK_URL` is server-only and optional — omit when Flask is suspended.
- Run checks with `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e`.

## 📄 License

MIT © [Aman Verma](https://github.com/AmanVerma1067). Stockfish.js is separately licensed under GPLv3 — see [public/stockfish-notice.txt](public/stockfish-notice.txt).
