import { test } from "node:test"
import assert from "node:assert/strict"
import { Chess } from "chess.js"
import { explain, hint } from "../lib/engine/coach.ts"

test("hints reveal the square before SAN", () => {
  const move = new Chess().move("Nf3")
  assert.doesNotMatch(hint(move, 1), /g1|f3/)
  assert.match(hint(move, 2), /knight on g1/)
  assert.match(hint(move, 3), /Nf3/)
})
test("hanging piece explanation requires a legal capture and no recapture", () => {
  const game = new Chess()
  game.move("e4")
  game.move("e5")
  const move = game.move("Qg4")
  const report = { quality: "Mistake", best: { pv: ["g1f3"] }, played: { pv: ["d1g4", "d8g4"] } }
  assert.doesNotMatch(explain(move, report), /recapture/)
  game.undo()
  const blunder = game.move("Qh5")
  assert.doesNotMatch(explain(blunder, { ...report, played: { pv: ["d1h5", "b8c6"] } }), /recapture/)
  const board = new Chess("4k3/8/8/8/8/4p3/8/K2Q4 w - - 0 1")
  assert.match(
    explain(board.move("Qd2"), {
      quality: "Blunder",
      best: { pv: ["d1e2"] },
      played: { pv: ["d1d2", "e3d2"] },
    }),
    /without a direct recapture/,
  )
})
test("knight fork names both attacked targets", () => {
  const board = new Chess("3q3k/8/8/4N3/8/8/8/K7 w - - 0 1")
  const move = board.move("Nf7+")
  assert.match(explain(move, { quality: "Best", best: { pv: [move.lan] } }), /forks the king and queen on d8/)
})
