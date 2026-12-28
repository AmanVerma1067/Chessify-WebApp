import test from "node:test"
import assert from "node:assert/strict"
import { Chess } from "chess.js"
import {
  boardResult,
  expire,
  newMatch,
  parseUci,
  play,
  remaining,
  replay,
  resign,
  undoTurn,
} from "../lib/chess/game.ts"

function sequence(...moves) {
  return moves.reduce(
    (m, move, i) => play(m, parseUci(move), m.game.turn(), (i + 1) * 1000),
    newMatch("rapid", 0),
  )
}
test("check allows a legal response and charges the defending clock", () => {
  const m = sequence("e2e4", "d7d5", "f1b5")
  assert.ok(m.game.inCheck())
  assert.equal(m.result, null)
  assert.equal(remaining(m, 5000).b, 597000)
  assert.equal(play(m, parseUci("e7e5"), "b", 5000), m)
  assert.equal(play(m, parseUci("c7c6"), "w", 5000), m)
  assert.equal(play(m, parseUci("c7c6"), "b", 5000).game.inCheck(), false)
})
test("undo restores human turn, previous move, both clocks and full stack", () => {
  const m = sequence("e2e4", "e7e5", "g1f3", "b8c6")
  const first = undoTurn(m, 5000)
  assert.deepEqual(first.game.history(), ["e4", "e5"])
  assert.deepEqual(first.times, { w: 598000, b: 599000 })
  assert.equal(first.history.at(-1).lan, "e7e5")
  assert.equal(first.game.turn(), "w")
  const empty = undoTurn(first, 9000)
  assert.deepEqual(empty.game.history(), [])
  assert.equal(undoTurn(empty, 10000), empty)
  assert.equal(undoTurn(sequence("e2e4", "e7e5", "g1f3"), 8000).game.fen(), first.game.fen())
  assert.equal(m.history.length, 4)
})
test("threefold, mate and post-game guards", () => {
  const cycle = ["g1f3", "g8f6", "f3g1", "f6g8"]
  const m = sequence(...cycle, ...cycle)
  assert.equal(m.result.reason, "threefold_repetition")
  assert.equal(play(m, parseUci("e2e4"), "w", 9000), m)
  assert.equal(undoTurn(m, 9000), m)
  assert.deepEqual(sequence("f2f3", "e7e5", "g2g4", "d8h4").result, { reason: "checkmate", winner: "b" })
})
test("special moves and terminal draws", () => {
  assert.equal(sequence("e2e4", "a7a6", "e4e5", "d7d5", "e5d6").game.get("d5"), undefined)
  assert.equal(sequence("e2e4", "e7e5", "g1f3", "b8c6", "f1e2", "a7a6", "e1g1").game.get("f1").type, "r")
  for (const p of "qrbn") {
    const { game } = replay(["a2a4", "h7h5", "a4a5", "h5h4", "a5a6", "h4h3", "a6b7", "h3g2", "b7a8" + p])
    assert.equal(game.get("a8").type, p)
  }
  assert.throws(() => replay(["a2a4q"]))
  assert.equal(boardResult(new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")).reason, "stalemate")
  assert.equal(boardResult(new Chess("7k/8/6K1/8/8/8/8/8 b - - 0 1")).reason, "insufficient_material")
  assert.equal(boardResult(new Chess("7k/8/6K1/8/8/8/8/R7 b - - 100 80")).reason, "fifty_move_rule")
})
test("deadline wins over delayed actions, unlimited never expires, resignation is final", () => {
  const m = newMatch("blitz", 0)
  assert.equal(play(m, parseUci("e2e4"), "w", 300000).result.reason, "timeout")
  assert.equal(expire(newMatch("unlimited", 0), 1e10).result, null)
  const over = resign(sequence("e2e4"), "w", 3000)
  assert.deepEqual(over.result, { winner: "b", reason: "resignation" })
  assert.equal(play(over, parseUci("e7e5"), "b", 4000), over)
})
test("15+10 credits legal moves only and restores pre-increment times", () => {
  const start = newMatch("practice", 0)
  const one = play(start, parseUci("e2e4"), "w", 3000)
  const two = play(one, parseUci("e7e5"), "b", 7000)
  assert.deepEqual(two.times, {w:907000,b:906000})
  assert.deepEqual(undoTurn(two, 8000).times, {w:897000,b:900000})
  assert.equal(play(start, parseUci("e2e4"), "w", 900000).result.reason, "timeout")
})
