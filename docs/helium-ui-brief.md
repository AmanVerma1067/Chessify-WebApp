# Helium implementation brief

Work on the current `modernization` branch after reading [handoff](chessify-handoff.md). Phases 1–3 own the behavior. Phase 4 owns the presentation. Check the working tree, preserve existing changes and commit each verified task separately. Do not push, merge or deploy.

## Stable UI contract

Read `GameContextValue` exported from `Frontend/components/game-context.tsx`. Consume it through `useGame()` below the existing GameProvider. Render from these values on every update.

| UI need | Source and permitted actions |
|---|---|
| Board | Treat `game` as read-only. Use `game.board()`, `game.turn()`, `game.get(square)`, `fen`, `boardFlipped`. Keep algebraic `data-position` attributes independent of orientation. |
| Moves | `history` contains chess.js Move objects in ply order. Use `.san`, `.color`, `.captured`, `.promotion`. `currentMove` counts plies. `lastMove` can be undefined. Compute material from current pieces, including promoted pieces. |
| Interaction | Gate tap and drag using `canMove` and `assignedColor`. Call `selectPiece(square or null)`, use `selectedPiece` and `legalMoves` for the selected square. Move objects include `.to`, `.isCapture()` and `.isEnPassant()`. Keep the existing drag/drop callbacks. `makeMove(from,to,promotion?)` submits intent. Only accepted state changes render. |
| Promotion | `pendingPromotion` is null or contains from/to. Use `game.turn()` for the pawn color. Call `handlePromotion("q" / "r" / "b" / "n")` or `cancelPromotion()`. |
| State | `gameType` is ai or pvp. `phase` is waiting, active or finished. `inCheck` is independent. Display `status` and `result` with its reason and nullable winner. Never infer winner from turn. |
| Time and identity | `timeWhite` and `timeBlack` are display seconds. Pass to `formatTime` including Infinity. Use `assignedColor` (w, b or spectator) for identity. Use orientation for bar placement. |
| AI | `botThinking`, `usingFallback`, `engineError`, `retryEngine()`. Retry only on failure. No strength claim or difficulty UI. `gameMode` is blitz, rapid or unlimited. `setGameMode(mode)` starts a fresh AI game. |
| Controls | `canUndo` with `undoMove()`, `canResign` with `resignGame()`. AI only uses `flipBoard()` and `resetGame()`. PvP New Game goes to `/?lobby=1`. Keep the AI `onHome` callback because that game runs on the home route. |
| PvP | `roomId`, `connection` (connecting, online, reconnecting or failed), `roomError`, `pendingAction`, `opponentConnected`, `spectatorCount`. The clock keeps running on disconnect. Keep room-status mounted through the existing game boundary. |
| Chat | `pvpChatMessages` has authoritative id, text, color and timestamp. Render once keyed by id. `await sendChat(text)` resolves to a boolean. Clear the submitted draft only on success. Spectators can chat. |

Do not edit the provider, hooks, engine, public engine assets, socket helper, API route, either backend, dependency files or deployment configuration. Do not create a second connection, clock, chess instance, result detector or move store. If a view needs new game behavior, record the request for Astra. The existing tests depend on accessible action names and `data-position`. Replace styling selectors with equally strong semantic assertions when restyling.

## Ordered tasks

1. **Board and preference.** Own `app/globals.css`, `components/square.tsx`, `chess-piece.tsx`, `chessboard.tsx` and a compact selector. Use board-scoped CSS variables and localStorage key `chessify.boardTheme`. Default Classic Green #BBF7D0 / #15803D. Add Ocean Blue #DCEAF5 / #3977A5, Walnut #F0D9B5 / #B58863 and Slate #D7DEE8 / #64748B. Invalid or unavailable storage must preserve Classic Green. Apply the preference outside game state. Keep the 12 PNG pieces. Use distinct quiet, capture, selected, last and check markers. Remove per-square scaling, repeating pulses and piece bounce. Verify a1 remains dark in both orientations, switching themes while thinking preserves the game, and switching in PvP preserves the seat and connection.
2. **Gameplay layout.** Own chess-game, navbar, right-panel, material-display, game-controls, move-history, bot-chat and footer presentation. Use near-black surfaces, strong typography and restrained borders. Put both clocks, identities and material beside the board with one turn indicator. Keep the board nearly full-width on mobile, concise controls below, history and chat in usable tabs. Preserve all confirmation dialogs, error feedback, copy, Retry, Home, attribution and license links. No duplicate timers or irrelevant controls. Test spectator, Black orientation, active check and finished views.
3. **Homepage and waiting states.** Restyle `app/page.tsx` and room-status while preserving the two primary actions and existing handlers. Keep six-character codes, keyboard joining, copy failure feedback and clear connecting, waiting and disconnected states. Never display private session data. No extra sections or new features.
4. **Dialogs and accessibility.** Refine promotion and game-status-popup. Keep all four choices visible, restore focus, label controls, support keyboard cancellation and reduced motion. Verify mobile scroll outside the board, tap and drag without accidental scrolling, visible focus and comfortable touch targets.
5. **Cleanup and verification.** Remove obsolete visual comments, repeated badges and unused imports. Reuse existing shadcn components. Confirm references before deleting any unused style or asset. Keep the README consistent with verified behavior. Add theme persistence and responsive checks to Playwright. Update the handoff with changed paths, test results and any gaps.

Run frontend typecheck, lint, unit tests and the production Playwright suite after integration. Record 360px, 390px, tablet and desktop results separately from real phone tests. Do not claim testing on a physical device from browser emulation.
