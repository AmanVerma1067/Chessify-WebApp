# Chessify modernization

Audited fa6456b on main. Work only on modernization. Keep the three existing deployable projects separate. No production changes, remote service wakeups, paid resources, secrets, push or merge. See [handoff](chessify-handoff.md) for progress and contracts.

## Architecture and baseline

Next.js 16 App Router renders the mode picker, AI game and dynamic room. The Pages API proxies AI moves. React 18, shadcn/ui, Tailwind, Framer Motion and react-dnd implement the interface. GameProvider coordinates chess.js, clocks, promotion, move history, AI and Socket.IO. Flask owns a PGN opening book, native Stockfish 17.1 and custom Python alpha-beta search. Express and Socket.IO own in-memory rooms with optional PostgreSQL analytics.

Preserve White vs AI, 5+0, default 10+0 and unlimited, undo, flip, new game, resign, bot messages, SAN history, material, highlight, tap, drag, all promotions, invitations, 10+0 PvP, player and spectator chat, spectators and the standalone Python GUI. Reuse the brand, twelve PNG pieces and vivid green. No accounts, ratings, takebacks, matchmaking, rematches or additional settings.

Baseline build passed with type checks disabled. Eight tsc errors across route params, icon, board, refs and unused mode toggle. next lint failed. No tests. Python syntax and native UCI handshake passed. Flask dependencies were missing. No deployed, device or database checks. Reproduced eight plies shrinking to one with lost repetition and spectator reassignment after White disconnected.

## Ordered work and acceptance

0. **P0 Foundation.** npm for both projects. Frontend/pnpm-lock.yaml targets Next 14 without Socket.IO. Pin dependencies, align chess.js 1.4, update Next 16 for security, replace next lint, remove ignoreBuildErrors and generated caches. Gate on strict tsc, ESLint and build.
1. **P0 Rules and lifecycle.** Frontend/components/game-context.tsx at baseline lines 235–264, 344, 450 and 487 loses the stack by cloning FEN. Lines 332, 366 and chess-piece.tsx:18 gate on playing. Lines 337–359 allow delayed stale writes. Lines 431–448 bypass promotion in PvP. Line 518 reports resignation as mate. Extract lib/chess transitions, replay, results and timestamps. Derive board and history from one game. Route taps, drags, controls, popup and chat through common permissions and result. Verify special moves, check escapes, repetition, 50 moves, terminal lock, restoration before and after an AI response, repeated undo, timeout, reset and stale work.
2. **P0 Engine, after 1.** Replace random moves in game-context:127 and public service in pages/api/chess.ts:37 with reusable, lazy same-origin Stockfish.js 19 lite single worker, then bounded Flask proxy, then explicit Retry. Ship license and corresponding source directions. Validate legal UCI moves and promotions. Chess-AI/main.py:19–29 lacks input and response checks. bot/stockfish_bot.py:5–9 initializes eagerly, lacks chess import and ignores limits. Fix native engine isolation and PGN path. bot/minimax.py:73 reverses the side, lines 6–35 cache cutoffs as exact indefinitely, lines 37–66 stand pat in check. Preserve custom search, add deadline, ordering, bounded cache and terminal scoring. Exercise real worker assets, fallback, failure, concurrency and cancellation.
3. **P0 Rooms, after 1 and 2.** app/game/[gameId]/page.tsx and game-context:216 both connect. lib/pvpSocket.ts hardcodes Render. Chess-PvP/server.js:37–88 assigns by socket ID, 91–149 loses history, splits confirmations and trusts chat, 151–184 abandons immediately. Use one session hook, opaque reconnect tokens, versioned snapshots, server clocks and acknowledged actions. Reserve seats, clocks run through disconnect, abort after both missing for 90 seconds. Test two players plus spectator, promotion, Black taps, stale moves, reconnect, chat and results.
   **P1 Persistence.** db.js currently swallows unordered writes and overwrites results. Order by unique game identity, record mover milliseconds, report failures, guard terminal updates. Preserve schema and database-free operation.
4. **P1 UI after contract freeze, separate assignment.** Helium owns presentation in homepage, lobby, board and panels. Compact persistent Classic Green, Ocean Blue, Walnut and Slate selector only. Retain #BBF7D0 and #15803D. No state, engine, protocol or persistence edits. Verify 360/390 px, tablet, desktop, keyboard, reduced motion, touch and theme isolation.
5. **P1 Documentation and release checks.** Update setup, notices, APIs and limitations. Run npm clean installs, typecheck, lint, tests, production build, Playwright, Python unittest and local Socket.IO integration. Record omitted checks honestly. Vercel may have pinned pnpm commands. Render remains suspended for Flask. Coordinated frontend and PvP rollout required. In-memory rooms do not survive process restart.

**P2** Defer evaluation tuning, decorative polish and unrelated dependency pruning when expensive. Astra owns all logic and integration. Update handoff at each phase and commit coherent verified units.

## Implementation record

Foundation and phase 1 are integrated. Strict builds and Node rule regressions pass. Resolve all blockers before presenting the final handoff. The clock helpers live with match transitions and the display hook. A separate result module was unnecessary.

Phase 2 uses the verified 19.0.2 browser assets and native Stockfish 17.1. Both advertise the 1320 minimum. Per Aman's update use UCI_LimitStrength, UCI_Elo 1320 and a depth 7 / 350 ms ceiling. Aim at recreational play around 1100–1300 without presenting a measured rating. Keep the Minimax API default depth 3, use depth 2 and 600 ms in Flask. No arbitrary moves. Testing playing strength would require a separate calibration suite.
