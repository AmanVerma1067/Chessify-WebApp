# Chessify multiplayer server

Run `npm ci` and `npm start` in Chess-PvP. Node 22 is recommended. Set PORT (default 3001) and optionally HOST in the process environment. Start with HOST=127.0.0.1 for local-only testing. The frontend needs NEXT_PUBLIC_PVP_URL before its build.

## Socket.IO contract

Send one object with each event and use an acknowledgement callback. An error contains an `error` string. Gameplay rejections can also return the authoritative state. See `Frontend/lib/pvpSocket.ts` for client types.

| Event | Request | Response or broadcast |
|---|---|---|
| create-room | token | roomId, a six-character server-generated code with White reserved |
| join-room | roomId, token | role, state, messages |
| sync-game | roomId | role, state, messages |
| move | roomId, gameId, revision, from, to, optional promotion | ok and revision, or error |
| resign | roomId, gameId, revision | ok and revision, or error |
| chat | roomId, text | ok or error |
| game-state | Server broadcast | Full authoritative snapshot |
| chat-received | Server broadcast | id, text, color, timestamp including sender |
| room-closed | Server notification | Expiration or session replacement reason |

Roles are `w`, `b` and `spectator`. Use a random 64-character lowercase hex token per room, stored privately in sessionStorage. Only the newest connection for a player owns that seat. Use independent contexts for separate players. Anyone with a code can watch and chat. Never share a token in a URL. Messages must contain 1–500 characters. The server retains the last 100 and accepts five per connection per five seconds.

Snapshots contain roomId, gameId, revision, phase, result, moves (ordered UCI), lastMove, fen, times (w/b remaining milliseconds), serverNow (epoch milliseconds), connected (w/b presence) and spectatorCount. A revision changes on gameplay transitions. Presence changes may have the same revision. Always submit the received revision. After a lost acknowledgement, resync before trying again.

Rapid 10+0 starts with both players present. Clocks keep running during disconnects. Both seats are reserved. After 90 seconds with both players absent the game is abandoned unless a clock expired first. Inactive waiting rooms expire after 15 minutes, finished rooms after 10. One server process holds all live state. Restart discards rooms.

## Optional analytics

Apply [schema.sql](schema.sql) to a dedicated PostgreSQL database and set PERSIST_GAMES=true and DATABASE_URL. Use trusted TLS certificates in production. The schema contains example analytics queries. UUID game IDs distinguish reused codes. Mover clock snapshots are milliseconds. A write failure logs the operation and game ID, suppresses subsequent dependent writes and can leave a game in_progress. Gameplay continues.

Run `npm test`. Set TEST_DATABASE_URL to an isolated test database for the real SQL test, which uses a transaction and rolls it back. The remaining tests run without a database.
