# Chessify handoff

**Phases 1–4 complete on `modernization` from fa6456b.** Main and hosted services untouched. Phase 4 UI modernization and cleanup are finished per the [Helium UI brief](helium-ui-brief.md). See the [audit and implementation record](chessify-modernization-plan.md). Use `git diff --name-status fa6456b...HEAD` for the full branch inventory and `git diff --name-status ecba952...HEAD` for Phase 4 UI changes.

## Stable interfaces

- UI reads `GameContextValue` through `useGame()`. Full field list and actions are in the [UI brief](helium-ui-brief.md#stable-ui-contract). Provider, hooks, rules, networking, engine, public engine assets, API route, both backends, dependency files and deployment configuration remain untouched by Phase 4.
- AI primary is the reusable single-threaded Stockfish 19 Lite worker. Both Stockfish builds advertise 1320 as minimum. Requests use limited strength, depth 7 and up to 350 ms. No measured Elo claim. Flask uses the PGN book, native Stockfish or bounded depth-two custom Minimax. Failed searches pause for explicit Retry.
- `POST /api/chess` forwards `{fen, moves?}` to `POST /get_bot_move`. Moves are UCI from start. Success returns `{move, new_fen, source}`. Errors include `error.code`. Missing server-only FLASK_URL disables fallback.
- Multiplayer uses the [room protocol](../Chess-PvP/README.md). The server owns chess.js history, clocks, chat and results. Seats survive refresh in the same browser tab. Clocks run through disconnect. Both missing for 90 seconds abandons the game unless timeout occurs first. No PvP undo, local reset or rematch.

## Phase 4 completed work

- **Design tokens & board themes** (`6640c12`): Consolidated dark studio palette tokens in `Frontend/app/globals.css` and `Frontend/tailwind.config.ts` (removed partial color overrides that shadowed Tailwind defaults). Set `dark` class on `<html>` with updated metadata/viewport in `Frontend/app/layout.tsx`. Added `Frontend/components/board-theme.tsx` managing board-scoped CSS variables under `data-board-theme` and `localStorage` key `chessify.boardTheme` completely outside game state. Preserved Classic Green (`#BBF7D0` / `#15803D`) as default and added Ocean Blue (`#DCEAF5` / `#3977A5`), Walnut (`#F0D9B5` / `#B58863`) and Slate (`#D7DEE8` / `#64748B`), with safe fallback to Classic Green for invalid or unavailable storage.
- **Chessboard, squares & pieces** (`6640c12`): Switched `chessboard.tsx` to an `aspect-square` 8×8 grid with ARIA `grid`/`row`/`gridcell` roles, inside-corner coordinates that follow board orientation, and `a1` always dark in both orientations. Preserved all 12 `/pieces/*.png` assets and algebraic `data-position` attributes. Added distinct quiet-move dots, capture/en passant rings, selected overlay, warm last-move wash and static radial check highlight. Removed per-square scaling, repeating pulses, piece bounce, drag rotation and dead placeholder fallbacks.
- **Gameplay layout & panels** (`078602f`, `0675185`): Rebuilt `chess-game.tsx`, `navbar.tsx`, `material-display.tsx` (top/bottom player bars), `right-panel.tsx`, `move-history.tsx`, `bot-chat.tsx`, `game-controls.tsx` and `footer.tsx`. Placed one clock, side identity, role tag, check/disconnect state and computed material advantage per player bar above and below the board with no duplicate clocks. Mounted the compact `BoardThemeSelector` in the navbar. Added `aria-current="step"` / `data-current-move="true"` on the active ply in move history. Kept Undo and Flip Board out of PvP controls while preserving `New Game` (`/?lobby=1`) and `Resign Game`. Wrapped gameplay and homepage in `<MotionConfig reducedMotion="user">` with CSS reduced-motion rules. Polished navbar wrapping, 360px `"Chessify"` header fit and desktop above-the-fold board/clock sizing.
- **Homepage, lobby & waiting room** (`6914e68`): Restyled `Frontend/app/page.tsx`, `Frontend/app/game/[gameId]/page.tsx` and `Frontend/components/room-status.tsx` with the dark studio grid backdrop, preserving the two primary actions, six-character code input with form/Enter submission, copy-link success/failure feedback, connecting/reconnecting/waiting/failed states, retry and lobby links without exposing private session data.
- **Dialogs & accessibility** (`86e274f`): Refined `promotion-dialog.tsx` (all four choices visible, initial focus, Tab trap, `Escape` cancel, focus restoration) and `game-status-popup.tsx` (non-blocking bottom-center card, semantic outcome accents, `Escape` dismiss, accessible dismiss label, primary/Home actions). Restyled confirm `AlertDialog`s in `game-controls.tsx`.
- **Cleanup & regression tests** (`55fdedf`, `0675185`): Deleted confirmed-unused `Frontend/styles/globals.css` and `Frontend/public/placeholder*` assets. Updated `Frontend/e2e/ai.spec.ts` to assert on `[data-current-move="true"]` instead of the removed `.font-mono.bg-cyan-900` class. Added `Frontend/e2e/ui.spec.ts` covering theme defaults/swatches, orientation invariant, persistence, invalid storage fallback, theme switching during AI thinking and live PvP, no horizontal overflow, clock/board visibility and above-the-fold layout checks.

## Verification

- **Phase 4 static & unit checks** (Node v22.21.1 via IDE runtime; `npm` not on container `PATH` so binaries in `Frontend/node_modules/.bin` and `node` were invoked directly):
  - `tsc --noEmit --incremental false`: passed (0 errors).
  - `eslint .`: passed (0 errors, 0 warnings).
  - `node --experimental-strip-types --test tests/*.test.mjs`: 8/8 passed.
  - `next build` (Next.js 16.5.3 Turbopack with `NEXT_PUBLIC_PVP_URL=http://127.0.0.1:3211` and empty `FLASK_URL`): passed.
- **Phase 4 production Chromium Playwright suite** (`ai.spec.ts`, `pvp.spec.ts`, `ui.spec.ts` against local `next start` + `Chess-PvP/server.js`): **16 passed, 1 skipped** (live Flask fallback case skipped because `TEST_FLASK` was not set in this run).
  - Verified viewports via Chromium emulation and visual screenshot inspection: `360×800`, `390×844`, `768×1024` (tablet) and `1280×800` (desktop). Screenshots confirmed zero horizontal overflow, full `"Chessify"` header at 360px, single-row board theme selector, full board and both clocks visible above the fold at 1280×800, and clean Classic Green / Walnut / landing / lobby / waiting room rendering.
- **Earlier Phases 1–3 verification** (unchanged code): Clean npm installs, 10 PvP tests including temporary PostgreSQL 18.1, 8 Python tests including native Stockfish 17.1 and concurrent Flask requests, and the live Flask Chromium case passed during Phase 3.

## Boundaries, remaining issues and Astra review

- **Unverified environments**: Physical mobile phones, Safari, Firefox, the standalone Python Pygame GUI and live production deployments remain unverified. Browser emulation does not substitute for physical device testing.
- **Not re-run in Phase 4**: `TEST_FLASK=1` live Python fallback Chromium test, Python unit tests and `Chess-PvP` backend/PostgreSQL tests (no backend, engine, hook, provider or protocol files were modified).
- **For Astra's final review**:
  - Run the combined release check on a host with `npm` (`npm ci` / `npm run test:e2e` with `TEST_FLASK=1` if desired) before any coordinated frontend + `Chess-PvP` deployment.
  - Verify Vercel build overrides still use `npm` with `NEXT_PUBLIC_PVP_URL` configured.
  - Minor existing advisories remain unchanged: React 18 deprecation notice under Next.js 16, ESLint 9 / transitive `glob` notices, `python-chess` asyncio notice on Python 3.14, and Node `MODULE_TYPELESS_PACKAGE_JSON` warning when stripping TS types in unit tests.
  - Functional observation: `PromotionDialog` keeps the promotion color aligned with `game.turn()` and `handlePromotion` / `cancelPromotion` from `useGame()`; no architectural issues or blockers were encountered during UI modernization.
