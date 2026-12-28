# ♟️ Chessify

Play against a browser chess engine or invite a friend to an anonymous multiplayer room. Chessify uses a Next.js frontend, an optional Flask AI service and a Node.js multiplayer server.

[Hosted frontend](https://chessify.aman1067.xyz/) · [Modernization plan](docs/chessify-modernization-plan.md) · [Handoff](docs/chessify-handoff.md) · [Helium UI brief](docs/helium-ui-brief.md)

The modernization branch is for local development. Hosted services may run an earlier version.

## Gameplay

- Play White against the AI in Blitz 5+0, Rapid 10+0 or Unlimited. Flip the board, undo a turn while active, resign or start a new game.
- Create a Rapid 10+0 room and send the link or six-character code. The creator has White, the next player has Black and later visitors can watch and chat.
- Tap or drag pieces, choose promotions and follow legal destinations, material, clocks and algebraic move history. Check leaves play active. Chess.js automatically recognizes threefold repetition and the fifty-move rule.
- Multiplayer clocks continue through disconnects. Refresh the same tab to recover your seat while the room is alive. When both players leave, abandonment follows after 90 seconds unless timeout comes first.

## Architecture

| Project | Responsibilities |
|---|---|
| [Frontend](Frontend/README.md) | Next.js 16 App Router, React 18, TypeScript, Tailwind and shadcn/ui. GameProvider exposes replayable chess.js state and controls. The Pages API handles the optional fallback. |
| [Chess-AI](Chess-AI/README.md) | Flask, python-chess, PGN opening book, native Stockfish and custom alpha-beta Minimax. Includes an optional Pygame GUI. |
| [Chess-PvP](Chess-PvP/README.md) | Express and Socket.IO. Server-owned moves, sessions, clocks, results, chat and optional PostgreSQL analytics. |

The AI starts Stockfish.js 19 Lite Single in a dedicated worker on demand. It requests UCI limited strength at 1320 with short searches. This setting has no verified rating equivalence. A worker failure routes the position through POST /api/chess to the configured Flask POST /get_bot_move endpoint. If neither engine can respond, the AI clock pauses and Retry becomes available.

## Local setup

Use Node 22.22 or newer with npm and a recent Python 3 for the optional service. Each project runs separately. Keep configuration local. The example files contain no credentials.

### Frontend

```sh
cd Frontend
npm ci
npm run dev
```

Visit [localhost:3000](http://localhost:3000). See [frontend environment example](Frontend/.env.example) for local values. NEXT_PUBLIC_PVP_URL is browser-visible and must be available at build time for production. FLASK_URL stays server-side. Omit FLASK_URL when the service is suspended.

### Multiplayer

```sh
cd Chess-PvP
npm ci
npm start
```

The default port is 3001. See the [Socket.IO event contract](Chess-PvP/README.md). Optional persistence uses [schema.sql](Chess-PvP/schema.sql) and requires PERSIST_GAMES=true with DATABASE_URL in the server environment. By default the server works entirely in memory. Postgres records analytics, including each ply and the mover’s remaining time. A server restart loses active rooms.

### Optional Flask fallback

```sh
cd Chess-AI
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python main.py
```

Set FLASK_URL=http://127.0.0.1:5000 in the frontend server environment. Set STOCKFISH_PATH in the Python environment if the bundled Linux x86-64 executable is unsuitable. A missing executable falls back to the custom search.

## Verification

Run the following from the repository root after installing the projects. Activate the Python environment first to include the live Flask browser case.

```sh
(cd Chess-AI && python -m unittest discover -s tests -v)
(cd Chess-PvP && npm test)
cd Frontend
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
TEST_FLASK=1 npm run test:e2e
```

Set REQUIRE_NATIVE=1 for Python verification that requires native Stockfish. Set TEST_DATABASE_URL only for an isolated PostgreSQL test database. Without it the live SQL test is skipped. Playwright rebuilds Next.js for local use and starts isolated servers on ports 3210, 3211 and optionally 5210. Run the browser suite without TEST_FLASK to skip the live Python integration. Rebuild with the intended environment before using that build elsewhere.

## Deployment considerations

- Vercel uses the Frontend project root. Use npm ci including development dependencies and npm run build. Verify any old pnpm overrides before release.
- Build scripts copy the verified, unmodified worker and WASM to the same versioned public directory. Serve the worker as JavaScript and the binary as application/wasm. Keep license and source directions available. No multithreading headers or runtime CDN are needed.
- Deploy the matching frontend and Socket.IO service together. Use one multiplayer process and a WebSocket-capable host. Existing rooms are in memory and older clients use an incompatible event contract.
- Flask remains optional. A future Render setup must install requirements, supply a compatible executable when using native Stockfish and launch Gunicorn from Chess-AI. The existing service configuration has not been changed or deployed.

## Author and licensing

[Aman Verma](https://github.com/AmanVerma1067) · [LinkedIn](https://linkedin.com/in/amanverma1067)

The original application documentation identifies the project as MIT. Stockfish and Stockfish.js are separately licensed under GPLv3. See [browser attribution and corresponding source](Frontend/public/stockfish-notice.txt), [native license](Chess-AI/stockfish/Copying.txt) and [native source](Chess-AI/stockfish/src).
