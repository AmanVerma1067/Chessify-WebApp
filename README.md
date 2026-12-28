# ♟️ Chessify

Play against **Ami** (a friendly, browser-powered Stockfish chess opponent) or invite a friend to an anonymous multiplayer room. Chessify consists of a Next.js frontend, an optional Flask AI fallback service and a Node.js Socket.IO multiplayer server.

[Hosted frontend](https://chessify.aman1067.xyz/) · [Modernization plan](docs/chessify-modernization-plan.md) · [Handoff](docs/chessify-handoff.md) · [Helium UI brief](docs/helium-ui-brief.md)

The `modernization` branch is ready for final review before coordinated deployment. Hosted services may still run an earlier revision.

## Gameplay

- **Play vs Ami (White vs AI):** Choose Blitz 5+0, Rapid 10+0 (default) or Unlimited. Flip the board, undo a turn while active, resign or start a new game. Ami uses bounded presentation pacing (0.6–2.2s, scaled down or skipped under time pressure), contextual rule-based commentary in **Chat with Ami**, and a **Reveal strength** disclosure explaining the configured engine limit.
- **Play vs Friend (Rapid 10+0):** Create a room and share the link or six-character code. The creator holds White, the second player holds Black and later visitors can watch and chat.
- **Board & polish:** Classic Green (`#BBF7D0` / `#15803D`) default board with persistent **Ocean Blue**, **Walnut** and **Slate** themes (`chessify.boardTheme`), preserved piece assets, legal-move dots/capture rings, tap and drag moves, all promotions, algebraic move history, material counts and subtle synthesized Web Audio sound effects with persistent mute toggle (`chessify.soundMuted`).
- **Rules & recovery:** Check leaves play active. `chess.js` detects checkmate, stalemate, insufficient material, threefold repetition and the fifty-move rule. Undo restores the move stack and clocks cleanly in AI mode. Multiplayer clocks continue through disconnects; refresh the same tab to recover your seat while the room is alive. If both players leave, the game is abandoned after 90 seconds unless a clock expires first.

## Architecture

| Project | Responsibilities |
|---|---|
| [Frontend](Frontend/README.md) | Next.js 16 App Router, React 18, TypeScript, Tailwind, shadcn/ui, react-dnd, `chess.js` and Socket.IO client. `GameProvider` owns replayable game state and controls. The Pages API proxies the optional Flask fallback. |
| [Chess-AI](Chess-AI/README.md) | Optional Flask fallback, `python-chess`, PGN opening book, native Stockfish 17.1 and custom alpha-beta Minimax. Includes a standalone Pygame GUI. |
| [Chess-PvP](Chess-PvP/README.md) | Express and Socket.IO server owning authoritative rooms, opaque reconnect tokens, versioned snapshots, clocks, chat, results and optional PostgreSQL analytics. |

### AI Engine & Fallback Behavior

- **Primary (browser):** Lazy, reusable single-threaded **Stockfish.js 19.0.2 Lite Single** Web Worker served from `/engine/19.0.2/`. Requests `UCI_LimitStrength = true`, `UCI_Elo = 1320` (minimum supported by the build; fallback `Skill Level = 1`), `go depth 7 movetime <budget>` capped at `350 ms` (`max(1, min(350, floor(remainingMs / 10)))`).
- **Fallback (server proxy):** On worker failure, `POST /api/chess` validates `{ fen, moves? }` and forwards to server-only `FLASK_URL` (`POST /get_bot_move`). Flask tries: (1) PGN opening book (`fullmove_number <= 10`), (2) lazy native Stockfish 17.1 (`UCI_LimitStrength = True`, `UCI_Elo = 1320`, `Limit(time=0.35, depth=7)`), then (3) custom Python alpha-beta Minimax (`depth=2`, `time_limit=0.6`; public default remains depth 3).
- **Strength qualification:** `1320` is the **configured UCI Elo limit**, not an independently measured rating. No empirical Elo benchmark exists in this repository. All responses are validated against legal moves; if all engines fail, the AI clock pauses and exposes an explicit **Retry** button.

## Local setup

Use Node 22.22+ (22.21+ works for local tooling) with `npm`, and Python 3 for the optional Flask service. Keep configuration files local; `.env.example` files contain no secrets.

### Frontend

```sh
cd Frontend
npm ci
npm run dev
```

Visit [localhost:3000](http://localhost:3000). Copy values from [Frontend/.env.example](Frontend/.env.example) to `.env.local`:
- `NEXT_PUBLIC_PVP_URL`: browser-visible Socket.IO server URL (defaults to `http://localhost:3001` only in `next dev`; required at build time for production).
- `FLASK_URL`: server-only optional fallback URL. Omit when the Flask service is suspended.

### Multiplayer

```sh
cd Chess-PvP
npm ci
npm start
```

Runs on port `3001` by default (in memory, no database needed). See [Chess-PvP/README.md](Chess-PvP/README.md) for the Socket.IO contract and optional PostgreSQL analytics (`PERSIST_GAMES=true`, `DATABASE_URL`, [schema.sql](Chess-PvP/schema.sql)). Active rooms do not survive server restarts.

### Optional Flask fallback

```sh
cd Chess-AI
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python main.py
```

Set `FLASK_URL=http://127.0.0.1:5000` in `Frontend/.env.local`. Set `STOCKFISH_PATH` if the bundled Linux x86-64 executable is unsuitable.

## Verification

```sh
(cd Chess-AI && python -m unittest discover -s tests -v)
(cd Chess-PvP && npm test)
cd Frontend
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e            # add TEST_FLASK=1 to include live Flask fallback
```

Set `REQUIRE_NATIVE=1` for Python tests requiring native Stockfish. Set `TEST_DATABASE_URL` only for an isolated PostgreSQL test database.

## Deployment notes

- **Vercel (`Frontend`):** Use `npm ci` (including dev dependencies so `prebuild` copies the hash-verified Stockfish WASM assets) and `npm run build`. Check for any legacy `pnpm` overrides. Set `NEXT_PUBLIC_PVP_URL` **before building**. Leave `FLASK_URL` unset unless deploying Flask.
- **Render (`Chess-PvP`):** Deploy the matching `modernization` revision together with the frontend. Run a single room process on a WebSocket-capable host. Older frontend/backend versions use incompatible Socket.IO protocols.
- **Flask (`Chess-AI`):** Remains optional and suspended by default. If re-enabled later, install `requirements.txt`, provide a compatible Stockfish binary (or rely on Minimax) and launch Gunicorn from `Chess-AI`.

## Author and licensing

[Aman Verma](https://github.com/AmanVerma1067) · [LinkedIn](https://linkedin.com/in/amanverma1067)

The original application documentation identifies Chessify as MIT. Stockfish and Stockfish.js are separately licensed under GPLv3 — see [browser attribution and corresponding source](Frontend/public/stockfish-notice.txt), [native license](Chess-AI/stockfish/Copying.txt) and [native source](Chess-AI/stockfish/src).
