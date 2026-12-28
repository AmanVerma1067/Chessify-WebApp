# Chessify handoff

Branch `modernization` from fa6456b. [Plan and audit](chessify-modernization-plan.md). No production actions. Astra owns logic and contracts. Hold visual work until phase 3 is verified.

- Audit complete. Reproduced lost chess history and role theft on reconnect. Baseline build bypassed eight TS errors, lint failed, no tests existed.
- Decisions confirmed by Aman — npm throughout, PvP 10+0 continues while disconnected, both seats reserved, abandonment after both players are absent for 90 seconds.
- Next — restore checks, then gameplay, engine and multiplayer.
- Foundation — pinned npm dependencies, aligned chess.js, Next 16.5.3 security update, restored type validation and ESLint. Typecheck and production build passed. Lint exposed eight existing React state/effect violations in the provider, chat and result popup. Resolve in phase 1. React 18 deprecation warning retained to avoid a major upgrade.
- Strength preference — request UCI_LimitStrength with UCI_Elo 1320 when supported, use modest search budgets throughout. No exact rating claim.
- Phase 1 — lib/chess/game.ts and the AI/clock hooks drive GameProvider. Typed board, drag/drop, tap, promotion, results, chat and controls integrated. Five Node tests cover rules, clocks and undo. AI requests are abortable and identity-checked. The legacy room adapter will be replaced in phase 3.
- Browser engine — verified upstream hashes, GPL directions, WASM MIME, UCI minimum 1320 on both engines. Two production Chromium tests passed for WASM play, reuse, undo and offline Retry. Worker requests Elo 1320, depth 7 and at most 350 ms. UI must avoid rating claims. Proxy is now Flask-only.
- Flask — verified all eight Python tests, concurrent real native search, book and Minimax without a binary. All six AI browser cases passed, including the live local Flask proxy and cancellation on undo/reset/resign.
- Multiplayer — room.js, server.js, db.js and use-room.ts now own rules, connections and ordered persistence. The production Chromium test passed with independent White (390px), Black (360px) and spectator sessions, Black taps, refresh, chat, underpromotion and resignation. Verified writes with a disposable PostgreSQL 18.1 database.
