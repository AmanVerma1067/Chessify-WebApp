const { test } = require("node:test")
const assert = require("node:assert/strict")
const { once } = require("node:events")
const { io } = require("socket.io-client")
const { createServer } = require("../server")
const { createStore } = require("../db")

async function setup(t) {
  let time = 0
  const app = createServer({ store: createStore(null), now: () => time })
  app.server.listen(0, "127.0.0.1")
  await once(app.server, "listening")
  const clients = []
  t.after(async () => {
    for (const client of clients) client.disconnect()
    await new Promise((resolve) => app.io.close(resolve))
  })
  async function connect() {
    const client = io("http://127.0.0.1:" + app.server.address().port, {
      forceNew: true,
      reconnection: false,
    })
    clients.push(client)
    await once(client, "connect")
    return client
  }
  const w = await connect(),
    b = await connect(),
    s = await connect()
  const send = (client, event, data) => client.timeout(2000).emitWithAck(event, data)
  const { roomId } = await send(w, "create-room", { token: "a".repeat(64) })
  const join = (client, id) => send(client, "join-room", { roomId, token: id.repeat(64) })
  assert.equal((await join(w, "a")).role, "w")
  const { role, state } = await join(b, "b")
  assert.equal(role, "b")
  assert.equal((await join(s, "c")).role, "spectator")
  const submit = (client, event, data = {}) =>
    send(client, event, { roomId, revision: state.revision, gameId: state.gameId, ...data })
  return {
    w,
    b,
    s,
    send,
    connect,
    join,
    submit,
    advance: (ms) => {
      time += ms
      app.sweep()
    },
  }
}

test("all members receive one snapshot, duplicate and unauthorized moves fail", async (t) => {
  const { w, b, s, submit, send, join, connect } = await setup(t)
  const move = { from: "e2", to: "e4" }
  for (const player of [b, s, await connect()]) assert.ok((await submit(player, "move", move)).error)
  assert.ok((await send(w, "move", null)).error)
  assert.ok((await submit(w, "move", { from: "e2", to: "e5" })).error)
  const states = Promise.all([w, b, s].map((client) => once(client, "game-state")))
  assert.ok((await submit(w, "move", move)).ok)
  const [[one], [two], [three]] = await states
  assert.deepEqual(one, two)
  assert.deepEqual(one, three)
  assert.deepEqual(one.moves, ["e2e4"])
  assert.equal(JSON.stringify(one).includes("a".repeat(64)), false)
  assert.ok((await submit(w, "move", move)).error)
  assert.equal((await join(s, "c")).state.spectatorCount, 1)
  assert.ok((await submit(s, "resign", { revision: one.revision })).error)
  assert.ok((await submit(w, "resign", { revision: one.revision })).ok)
  assert.deepEqual((await submit(s, "sync-game")).state.result, { reason: "resignation", winner: "b" })
})
test("refresh restores a reserved seat; repeat join cannot promote a spectator", async (t) => {
  const { w, b, s, connect, join, submit, advance } = await setup(t)
  const gone = once(b, "game-state")
  w.disconnect()
  await gone
  advance(15000)
  assert.equal((await join(s, "c")).role, "spectator")
  const white = await connect()
  const response = await join(white, "a")
  assert.equal(response.role, "w")
  assert.equal(response.state.times.w, 585000)
  advance(585000)
  assert.equal((await submit(b, "sync-game")).state.result.reason, "timeout")
})
test("chat validates membership and length, supplies sender identity and retains one copy", async (t) => {
  const { w, b, s, connect, submit, send } = await setup(t)
  for (const text of ["", null, "x".repeat(501), {}]) assert.ok((await submit(w, "chat", { text })).error)
  assert.ok((await send(b, "chat", null)).error)
  assert.ok((await submit(await connect(), "chat", { text: "hey" })).error)
  const messages = Promise.all([w, b, s].map((c) => once(c, "chat-received")))
  await submit(s, "chat", { text: " Hello ", color: "w", timestamp: 51 })
  const [[a], [other], [sender]] = await messages
  assert.deepEqual(a, other)
  assert.deepEqual(a, sender)
  assert.equal(a.color, "spectator")
  assert.equal(a.text, "Hello")
  assert.equal(a.timestamp, 0)
  assert.deepEqual((await submit(s, "sync-game")).messages, [a])
  for (let i = 0; i < 4; i++) assert.ok((await submit(s, "chat", { text: "ok" })).ok)
  assert.ok((await submit(s, "chat", { text: "ok" })).error)
})
