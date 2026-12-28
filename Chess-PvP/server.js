const express = require("express")
const http = require("node:http")
const { randomInt, randomUUID } = require("node:crypto")
const cors = require("cors")
const { Server } = require("socket.io")
const { Room } = require("./room")
const db = require("./db")

function roomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("")
}
const validToken = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value)

function createServer({ store = db, now = Date.now, initialMs = 600000 } = {}) {
  const app = express()
  app.use(cors())
  const server = http.createServer(app)
  const io = new Server(server, { cors: { origin: "*" }, maxHttpBufferSize: 8192 })
  const rooms = new Map()
  const broadcast = (room, time) => io.to(room.code).emit("game-state", room.snapshot(time))
  function settle(room, time) {
    if (room.settle(time)) broadcast(room, time)
  }
  function sweep() {
    const time = now()
    for (const room of rooms.values()) {
      settle(room, time)
      const age = time - room.lastActivity
      if ((room.phase === "waiting" && age >= 900000) || (room.phase === "finished" && age >= 600000)) {
        rooms.delete(room.code)
        io.to(room.code).emit("room-closed", "Room expired")
        io.in(room.code).disconnectSockets(true)
      }
    }
  }
  const timer = setInterval(sweep, 250)
  timer.unref()
  server.on("close", () => clearInterval(timer))

  io.on("connection", (socket) => {
    let room, role, created
    let chatTimes = []
    let eventTimes = []
    // Validate before destructuring. Malformed packets never reach game logic.
    function handle(event, handler) {
      socket.on(event, (data, callback) => {
        const reply = typeof callback === "function" ? callback : () => {}
        const time = now()
        eventTimes = eventTimes.filter((t) => time - t < 1000)
        if (eventTimes.length >= 30) return reply({ error: "Too many requests" })
        eventTimes.push(time)
        if (!data || typeof data !== "object" || Array.isArray(data))
          return reply({ error: "Invalid request" })
        try {
          reply(handler(data, time))
        } catch (error) {
          console.error("[PvP] Event failed", event, error.name)
          reply({ error: "Request failed" })
        }
      })
    }

    handle("create-room", ({ token }, time) => {
      if (!validToken(token) || room) return { error: "Invalid session" }
      if (!created) {
        if (rooms.size >= 5000) return { error: "Server busy" }
        do {
          created = roomCode()
        } while (rooms.has(created))
        rooms.set(created, new Room(created, token, time, store, initialMs))
      }
      return { roomId: created }
    })

    function sync(time) {
      return { role, state: room.snapshot(time), messages: room.messages }
    }

    handle("join-room", ({ roomId, token }, time) => {
      if (typeof roomId !== "string" || !/^[A-Z0-9]{6}$/.test(roomId) || !validToken(token)) {
        return { error: "Invalid room code or session" }
      }
      const target = rooms.get(roomId)
      if (!target) return { error: "Room not found or expired" }
      if (room && room !== target) return { error: "Already in another room" }
      settle(target, time)
      if (!room) {
        room = target
        const seat = room.join(token, socket.id, time)
        role = seat.role
        if (seat.previous && seat.previous !== socket.id) {
          const old = io.sockets.sockets.get(seat.previous)
          old?.emit("room-closed", "Session opened in another tab")
          old?.disconnect(true)
        }
        socket.join(roomId)
        broadcast(room, time)
      }
      return sync(time)
    })

    function member(event, handler) {
      handle(event, (data, time) => {
        if (!room || rooms.get(data.roomId) !== room || !socket.rooms.has(room.code)) {
          return { error: "Join this room first" }
        }
        settle(room, time)
        return handler(data, time)
      })
    }
    member("sync-game", (_, time) => sync(time))
    for (const action of ["move", "resign"]) {
      member(action, (data, time) => {
        const error = room.act(socket.id, action, data, time)
        if (error) return { error, state: room.snapshot(time) }
        broadcast(room, time)
        return { ok: true, revision: room.revision }
      })
    }

    member("chat", ({ text }, time) => {
      if (typeof text !== "string" || text.length > 500 || !text.trim())
        return { error: "Use 1–500 characters" }
      chatTimes = chatTimes.filter((t) => time - t < 5000)
      if (chatTimes.length >= 5) return { error: "Please slow down" }
      chatTimes.push(time)
      const message = { id: randomUUID(), text: text.trim(), color: role, timestamp: time }
      room.messages.push(message)
      if (room.messages.length > 100) room.messages.shift()
      room.lastActivity = time
      io.to(room.code).emit("chat-received", message)
      return { ok: true }
    })

    socket.on("disconnect", () => {
      if (!room || rooms.get(room.code) !== room) return
      const time = now()
      room.settle(time)
      room.leave(socket.id, time)
      broadcast(room, time)
    })
  })
  return { server, io, sweep }
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3001)
  createServer().server.listen(port, process.env.HOST, () =>
    console.log("Realtime server running on port", port),
  )
}
module.exports = { createServer }
