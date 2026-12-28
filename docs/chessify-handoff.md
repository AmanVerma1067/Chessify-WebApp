# Chessify final handoff

**Branch:** `modernization` (branched from `fa6456b`; `main` and hosted services untouched).
**Status:** Phases 1–4 plus all requested follow-ups complete. AI and PvP manually tested and confirmed working locally by Aman. Ready for Astra's final review and coordinated release.

## Completed changes

- **Phases 1–3 (Astra, `fa6456b..ecba952`):** Foundation (Next 16.5.3, npm, `chess.js` 1.4.0, strict `tsc`/ESLint), replayable move stack and clock/undo transitions, Stockfish.js 19.0.2 Lite Single worker + bounded Flask proxy fallback, single-session Socket.IO rooms with 256-bit reconnect tokens, versioned snapshots, server-owned clocks, chat and optional ordered PostgreSQL analytics.
- **Phase 4 UI modernization & cleanup (`6640c12..e2c84ff`):** Dark studio design tokens (`app/globals.css`, `tailwind.config.ts`), board-scoped persistent themes (`Classic Green` `#BBF7D0`/`#15803D` default, `Ocean Blue`, `Walnut`, `Slate` via `chessify.boardTheme`), `aspect-square` ARIA chessboard with orientation-aware coordinates (`a1` always dark), preserved piece assets, compact single-clock player bars, tabbed panel, accessible promotion & game-result dialogs, removed unused `styles/globals.css` and `placeholder*` assets, and added `e2e/ui.spec.ts`.
- **Follow-up polish (`97f235f..2f9385d`):**
  - `97f235f`: Fixed `next-themes` SSR/client hydration mismatch (`style={{ colorScheme: "dark" }}` + `suppressHydrationWarning` on `<html>` in `app/layout.tsx`).
  - `9182b91`, `4cc7176`: Restored original navy chessboard-tiled homepage/lobby/waiting room (`.navy-chess-backdrop`), refined typography, buttons and Stockfish attribution; fixed `360px` time-control trigger (`5+0` / `10+0` / `∞`).
  - `84e7739`: Synthesized Web Audio sound effects (`lib/sound.ts`, `components/sound-effects.tsx`) for move, capture, castle, check and game over with persistent mute toggle (`chessify.soundMuted`), user-gesture unlock and strict deduplication (no historical sounds on join/reconnect/undo/reset).
  - `10291cd`, `4cc7176`: Bounded AI move pacing (`lib/engine/pacing.ts`, `hooks/use-ai-match.ts`) of 600–2200 ms subtracting elapsed engine time, scaled down below 45s and skipped at ≤15s remaining, cancelling cleanly on undo/reset/resign/timeout/unmount.
  - `138d8dc`: Deterministic rule-based commentary (`lib/bot-messages.ts`, `components/bot-chat.tsx`) covering phases, captures, en passant, castling, check, promotion, material swings and results.
  - `2f9385d`: **Ami** AI opponent personality (`components/player-avatars.tsx`, `material-display.tsx`, `right-panel.tsx`, `bot-chat.tsx`, `chess-game.tsx`, `bot-messages.ts`): colorful chess-themed Ami avatar, `You` avatar, **Chat with Ami** tab/copy, preserved color/clock/turn indicators and Stockfish attribution in footers, plus interactive **Reveal strength** disclosure.

## Engine configuration & strength evidence

Verified directly from source (`Frontend/lib/engine/worker.ts`, `request.ts`, `Chess-AI/main.py`, `bot/stockfish_bot.py`):

- **Primary (browser):** Stockfish.js **19.0.2 Lite Single** WASM worker. Sends `UCI_LimitStrength = true`, `UCI_Elo = 1320` (fallback `Skill Level = 1`), `go depth 7 movetime <budget>` where `budget = max(1, min(350, floor(remainingMs / 10)))` (3000 ms command timeout).
- **Fallback (`POST /api/chess` → Flask `POST /get_bot_move`):** (1) PGN opening book (`fullmove_number <= 10`), (2) lazy native Stockfish **17.1** (`UCI_LimitStrength = True`, `UCI_Elo = 1320` clamped to engine min/max, `Limit(time=0.35, depth=7)`), (3) custom Python alpha-beta Minimax (`depth=2`, `time_limit=0.6`; public function default is 3).
- **Empirical status:** **No empirical Elo benchmark or calibration tournament exists in this repository.** `1320` is the **configured UCI Elo limit** (the minimum supported by both Stockfish builds), not an independently measured rating. Real strength varies with hardware, depth/time caps and fallback layer.

## Test results

- **Final run (Phase 4 + Ami, Node v22.21.1):**
  - `tsc --noEmit --incremental false`: passed (0 errors).
  - `eslint .`: passed (0 errors, 0 warnings).
  - `node --experimental-strip-types --test tests/*.test.mjs`: **14/14 passed** (`game`, `engine`, `pacing`, `bot-messages`).
  - `next build` (Next.js 16.5.3 Turbopack): passed.
  - `next dev` console check: **0 errors** (hydration badge resolved).
  - Playwright Chromium suite (`ai.spec.ts`, `pvp.spec.ts`, `ui.spec.ts`): **18 passed, 1 skipped** (`TEST_FLASK` unset). Verified `360×800`, `390×844`, `768×1024` and `1280×800` viewports, Ami identity, **Reveal strength** popover, **Chat with Ami**, mute persistence, pacing cancellation and board themes.
- **Manual verification (user):** Both AI and local PvP gameplay confirmed working correctly.
- **Earlier Phases 1–3 verification (unchanged backend/engine):** 8 Python tests (including native Stockfish 17.1 and concurrent Flask requests), 10 `Chess-PvP` tests (including temporary PostgreSQL 18.1) and the live `TEST_FLASK=1` Chromium case passed.

## Required deployment environment variables

- **Frontend (Vercel, root `Frontend`):**
  - `NEXT_PUBLIC_PVP_URL` — browser-visible URL of the deployed `Chess-PvP` Socket.IO service (**must be set before build**).
  - `FLASK_URL` — server-only optional fallback URL. **Omit** while Flask remains suspended.
  - Build command: `npm ci` (with dev dependencies so `prebuild` copies Stockfish WASM assets) + `npm run build`. Check for legacy `pnpm` overrides.
- **Multiplayer (`Chess-PvP`, Render):**
  - `PORT` (provided by host, default `3001`), optional `HOST`.
  - Optional analytics: `PERSIST_GAMES=true` and `DATABASE_URL` (after applying `Chess-PvP/schema.sql`). Leave unset for in-memory mode.
- **Optional Flask (`Chess-AI`):**
  - Optional `STOCKFISH_PATH` if bundled Linux x86-64 binary is unsuitable.

## Remaining remote-deployment checks & limitations

- Push and deploy **Frontend** and **Chess-PvP** together (new Socket.IO protocol with `create-room` `{ token }` ack and versioned snapshots is incompatible with the old Render server).
- Run `Chess-PvP` as a single WebSocket-capable process; in-memory rooms do not survive process restarts.
- Verify on real mobile phones, Safari, Firefox and production HTTPS/WSS URLs (only Chromium emulation was automated).
- Re-run `TEST_FLASK=1 npm run test:e2e`, Python tests and `Chess-PvP` tests only if backend/engine changes are made or Flask is re-enabled.
- Known non-blocking advisories: React 18 deprecation warning in Next 16, ESLint 9 / transitive `glob` warnings, `python-chess` asyncio notice on Python 3.14, Node `MODULE_TYPELESS_PACKAGE_JSON` warning on stripped TS tests, and Next 16.5.3 `next dev` auto-generating `Frontend/AGENTS.md`.

## Files for Astra's final review

Use `git log --oneline ecba952..HEAD` and `git diff --name-status ecba952...HEAD`. Key files to spot-check:
- `Frontend/hooks/use-ai-match.ts` & `Frontend/lib/engine/pacing.ts` — only Phase 4+ change inside a hook (bounded presentation delay, `setFallback(null)` on resolved move, abort/timer cleanup).
- `Frontend/app/layout.tsx` — `colorScheme: "dark"` + `suppressHydrationWarning` hydration fix.
- `Frontend/components/player-avatars.tsx`, `material-display.tsx`, `bot-chat.tsx`, `right-panel.tsx`, `chess-game.tsx` & `lib/bot-messages.ts` — Ami personality, **Reveal strength** wording, **Chat with Ami**.
- `Frontend/lib/sound.ts` & `components/sound-effects.tsx` — Web Audio synthesis, unlock, mute persistence and event deduplication.
- `Frontend/app/page.tsx`, `app/globals.css`, `components/room-status.tsx`, `components/navbar.tsx`, `components/board-theme.tsx` — navy homepage, themes and responsive headers.
- `Frontend/e2e/ui.spec.ts`, `e2e/ai.spec.ts`, `tests/pacing.test.mjs`, `tests/bot-messages.test.mjs` — updated/added regression tests.
- Docs: `README.md`, `Frontend/README.md`, `docs/chessify-modernization-plan.md`, `docs/chessify-handoff.md`.
