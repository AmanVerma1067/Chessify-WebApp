# Chessify frontend

Next.js 16 (Turbopack), React 18, TypeScript, Tailwind, shadcn/ui, `react-dnd`, `chess.js`, Web Audio API and Socket.IO client. Use Node 22 and `npm`. Run `npm ci`, copy needed values from [.env.example](.env.example) into `.env.local`, and run `npm run dev`.

## Key features

- **Homepage & lobby:** Restored navy chessboard-tiled landing page (`Play vs AI` / `Play vs Friend`), friend lobby with six-character room codes, and waiting/connecting/reconnecting/failed room status cards.
- **AI opponent (Ami):** Dedicated single-threaded Stockfish.js 19.0.2 Lite Single Web Worker (`UCI_LimitStrength = true`, `UCI_Elo = 1320`, `depth 7`, `350 ms` max; configured limit, not an independently measured rating). Includes bounded presentation pacing (`lib/engine/pacing.ts`), deterministic rule-based commentary (`lib/bot-messages.ts`, **Chat with Ami**), avatars and an interactive **Reveal strength** disclosure (`components/player-avatars.tsx`).
- **Board themes & sound:** Board-scoped CSS variables with persistent `chessify.boardTheme` preference (Classic Green default, Ocean Blue, Walnut, Slate) and synthesized Web Audio sound effects with persistent `chessify.soundMuted` mute toggle (`lib/sound.ts`, `components/sound-effects.tsx`). Switching themes or mute state never resets game or socket state.
- **Engine assets:** `predev` and `prebuild` copy the hash-verified Stockfish.js 19 Lite Single worker, WASM and license to `public/engine/19.0.2/`. Keep both files together with JavaScript and `application/wasm` MIME types. No runtime CDN or COOP/COEP headers are required. See [license and source directions](public/stockfish-notice.txt).

## Environment

- `NEXT_PUBLIC_PVP_URL`: browser-visible Socket.IO server URL (defaults to `http://localhost:3001` only in `next dev`; required at production build time).
- `FLASK_URL`: server-only optional fallback URL forwarding `POST /api/chess` to Flask `POST /get_bot_move`. Omit when Flask is suspended.

## Commands

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e` (see [root verification guide](../README.md#verification)). Note that `next dev` in Next.js 16.5.3 may auto-create `Frontend/AGENTS.md`.
