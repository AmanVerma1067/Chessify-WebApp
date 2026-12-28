# Chessify handoff

**Phases 1–3 complete on `modernization` from fa6456b.** Main and hosted services untouched. Next assignment is [Helium UI and cleanup](helium-ui-brief.md). See the [audit and implementation record](chessify-modernization-plan.md). Use `git diff --name-status fa6456b...HEAD` for the exact file inventory.

## Stable interfaces

- UI reads `GameContextValue` through `useGame()`. Full field list and actions are in the [UI brief](helium-ui-brief.md#stable-ui-contract). Provider, hooks, rules, networking, backend and engine assets remain Astra-owned.
- AI primary is the reusable single-threaded Stockfish 19 Lite worker. Both Stockfish builds advertise 1320 as minimum. Requests use limited strength, depth 7 and up to 350 ms. No measured Elo claim. Flask uses the PGN book, native Stockfish or bounded depth-two custom Minimax. Failed searches pause for explicit Retry.
- `POST /api/chess` forwards `{fen, moves?}` to `POST /get_bot_move`. Moves are UCI from start. Success returns `{move, new_fen, source}`. Errors include `error.code`. Missing server-only FLASK_URL disables fallback.
- Multiplayer uses the [room protocol](../Chess-PvP/README.md). The server owns chess.js history, clocks, chat and results. Seats survive refresh in the same browser tab. Clocks run through disconnect. Both missing for 90 seconds abandons the game unless timeout occurs first. No PvP undo, local reset or rematch.

## Verification

Clean npm installs in both projects. Production Next 16.5.3 build with strict types, standalone typecheck and ESLint passed. Node 22.22.0 ran 8 frontend tests and 10 PvP tests including real temporary PostgreSQL 18.1. Python 3.14 ran 8 tests including real native Stockfish 17.1 and concurrent Flask requests. All 10 production Chromium cases passed with local Flask, Socket.IO, independent browser sessions, touch emulation at 360/390px, desktop drag, disconnect, promotion and cancellation. Commands are in the [root README](../README.md).

## Boundaries and pending work

- Helium owns the visual redesign, themes and full responsive/accessibility review. No changes to player identity, state transitions or protocol. Physical phones, Safari, Firefox, tablet layout, GUI and production deployments remain unverified.
- Use npm and set NEXT_PUBLIC_PVP_URL before building. The new protocol needs a coordinated frontend/PvP release and a single live room process. Restart loses rooms. Analytics are best effort and never restore a game. The suspended Flask service stays off.
- React 18 is deprecated by Next 16. ESLint 9 and transitive glob emit deprecation warnings. python-chess warns about a future asyncio removal on Python 3.14. Review separately before major upgrades.
