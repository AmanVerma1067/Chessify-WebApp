const test = require("node:test")
const assert = require("node:assert/strict")
const { Room } = require("../room")

function fixture(initialMs) {
  const events = []
  const store = {
    recordGameStart: (...args) => events.push(["start", ...args]),
    recordMove: (...args) => events.push(["move", ...args]),
    recordGameEnd: (...args) => events.push(["end", ...args]),
  }
  const room = new Room("ABC123", "white", 0, store, initialMs)
  room.join("white", "w", 0)
  room.join("black", "b", 100)
  const act = (uci, now = 200) =>
    room.act(
      room.game.turn(),
      "move",
      {
        gameId: room.gameId,
        revision: room.revision,
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4],
      },
      now,
    )
  return { room, events, act }
}

test("sessions reserve both seats, clocks run through disconnect and terminal events happen once", () => {
  const { room, events, act } = fixture()
  assert.equal(act("e2e4", 1100), null)
  assert.equal(events[1].at(-1), 599000)
  room.leave("b", 1200)
  assert.equal(room.join("observer", "s", 1500).role, "spectator")
  assert.equal(room.remaining(2000).b, 599100)
  assert.equal(room.join("black", "b2", 2500).role, "b")
  room.leave("b", 3000)
  assert.equal(room.players.b, "b2")
  room.settle(601100)
  assert.deepEqual(room.result, { reason: "timeout", winner: "w" })
  room.leave("w", 601200)
  room.settle(999999)
  assert.equal(events.filter((e) => e[0] === "end").length, 1)
})
test("both away for 90 seconds, recovery, and first deadline precedence", () => {
  for (const ms of [600000, 5000]) {
    const { room } = fixture(ms)
    room.leave("w", 200)
    room.leave("b", 300)
    assert.equal(room.settle(400), false)
    room.join("white", "w", 500)
    assert.equal(room.abandonAt, null)
    room.leave("w", 600)
    room.settle(100000)
    assert.equal(room.result.reason, ms === 5000 ? "timeout" : "abandoned")
  }
})
test("promotion choice is required and recorded", () => {
  const { room, act } = fixture()
  for (const m of ["a2a4", "h7h5", "a4a5", "h5h4", "a5a6", "h4h3", "a6b7", "h3g2"]) assert.equal(act(m), null)
  assert.ok(act("b7a8"))
  assert.ok(act("b7a8k"))
  assert.equal(act("b7a8n"), null)
  assert.equal(room.game.get("a8").type, "n")
})
test("history-based draw and mate stop further play", () => {
  for (const [moves, reason] of [
    [["g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1", "f6g8"], "threefold_repetition"],
    [["f2f3", "e7e5", "g2g4", "d8h4"], "checkmate"],
  ]) {
    const { room, act } = fixture()
    for (const move of moves) assert.equal(act(move), null)
    assert.equal(room.result.reason, reason)
    assert.ok(act("e2e4"))
  }
})
