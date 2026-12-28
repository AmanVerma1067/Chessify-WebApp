# Chessify frontend

Next.js 16, React 18, TypeScript, Tailwind, shadcn/ui, react-dnd, chess.js and Socket.IO. Use Node 22.22 or newer and npm. Run `npm ci`, copy the settings you need from [.env.example](.env.example) into your local environment, then run `npm run dev`.

The homepage starts an AI game or opens the friend lobby. The room route keeps one provider mounted from waiting through completion. See the [UI contract](../docs/helium-ui-brief.md) and [multiplayer protocol](../Chess-PvP/README.md).

Development and production builds copy the hash-verified Stockfish.js 19 lite single worker, WASM and license from the npm package. Install dev dependencies for builds. Keep both assets together with JavaScript and application/wasm MIME types. The browser worker needs no runtime CDN or cross-origin isolation. See [license and source directions](public/stockfish-notice.txt).

Set NEXT_PUBLIC_PVP_URL before building and FLASK_URL on the server when the optional fallback is available. The Pages API rejects invalid positions and validates responses. The normal WASM path makes no backend requests.

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. See the [root testing guide](../README.md#verification) for production browser tests.
