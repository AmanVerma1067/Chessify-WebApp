# ♟️ Chessify PvP Server

Real-time multiplayer chess server built with **Node.js 22**, **Express**, and **Socket.IO**. Owns authoritative `chess.js` game state, clocks, reconnect tokens, spectators, chat, and optional PostgreSQL analytics.

---

## 🚀 Getting Started

```bash
cd Chess-PvP
npm ci
npm start
```

Starts on **port 3001** by default (in memory — no database required).

```text
Realtime server running on port 3001
```

Run tests with:
```bash
npm test
```
Set `TEST_DATABASE_URL` only for an isolated PostgreSQL test database (runs in a rolled-back transaction).

---

## ⚙️ Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Port on which the server listens |
| `HOST` | all interfaces | Bind host (`0.0.0.0` on Render; `127.0.0.1` for local-only) |
| `PERSIST_GAMES` | `false` | Set `true` to record PvP games/moves to PostgreSQL |
| `DATABASE_URL` | unset | PostgreSQL connection string (used only when `PERSIST_GAMES=true`) |

---

## 🔌 Socket.IO Events

Send one object per event with an acknowledgement callback. Errors return `{ error }`. Gameplay rejections may also return the authoritative `state`. See `Frontend/lib/pvpSocket.ts` for client types.

| Direction | Event | Request | Response / Broadcast |
|---|---|---|---|
| Client → Server | `create-room` | `{ token }` | `{ roomId }` (6-char server code, White reserved) |
| Client → Server | `join-room` | `{ roomId, token }` | `{ role, state, messages }` |
| Client → Server | `sync-game` | `{ roomId }` | `{ role, state, messages }` |
| Client → Server | `move` | `{ roomId, gameId, revision, from, to, promotion? }` | `{ ok: true, revision }` or `{ error, state? }` |
| Client → Server | `resign` | `{ roomId, gameId, revision }` | `{ ok: true, revision }` or `{ error, state? }` |
| Client → Server | `chat` | `{ roomId, text }` | `{ ok: true }` or `{ error }` |
| Server → Client | `game-state` | — | Full authoritative snapshot |
| Server → Client | `chat-received` | — | `{ id, text, color, timestamp }` (including sender) |
| Server → Client | `room-closed` | — | Expiration or session replacement reason |

Roles are `w`, `b`, and `spectator`. Clients generate a private 64-character hex token per room stored in `sessionStorage` (never placed in URLs). Chat messages must be 1–500 characters; the server retains the last 100 and limits each connection to 5 messages per 5 seconds.

---

## 🏗️ Architecture Overview

```text
┌──────────────┐         WebSocket          ┌──────────────────┐
│   Client A   │◄──────────────────────────►│                  │
│   (White)    │                            │   Node.js 22 +   │
└──────────────┘                            │   Express +      │
                                            │   Socket.IO      │
┌──────────────┐         WebSocket          │                  │
│   Client B   │◄──────────────────────────►│   Server         │
│   (Black)    │                            │                  │
└──────────────┘                            │  ┌────────────┐  │
                                            │  │  chess.js  │  │
┌──────────────┐         WebSocket          │  │ + room.js  │  │
│  Spectators  │◄──────────────────────────►│  │  (clocks)  │  │
└──────────────┘                            │  └────────────┘  │
                                            └──────────────────┘
```

- Rapid **10+0** starts once both players join.
- Clocks keep running through disconnects; seats stay reserved for tab-refresh recovery.
- If both players stay absent for **90 seconds**, the game is abandoned unless a clock expires first.
- Idle waiting rooms expire after **15 minutes**; finished rooms expire after **10 minutes**.
- One server process holds all live state; restarts discard active rooms.

---

## 🗄️ Optional PostgreSQL Analytics

Apply [schema.sql](schema.sql) to a dedicated PostgreSQL database and set `PERSIST_GAMES=true` and `DATABASE_URL` (trusted TLS in production). Writes run through an ordered queue per game UUID (`games` + append-only `moves` with mover `time_remaining_ms`). Failed writes are logged without interrupting gameplay.

---

## 📬 Contact

**Aman Verma** — [@AmanVerma1067](https://github.com/AmanVerma1067)
