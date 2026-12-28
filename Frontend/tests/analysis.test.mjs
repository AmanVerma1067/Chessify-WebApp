import { test } from "node:test"
import assert from "node:assert/strict"
import { Chess } from "chess.js"
import { evaluationLabel, parseSearch, reviewMove, classify } from "../lib/engine/analysis.ts"

const signal = new AbortController().signal
const lines = (move, score, depth = 9) => [
  "info depth " + depth + " seldepth 11 score " + score + " nodes 100 pv " + move,
  "bestmove " + move,
]
test("ignore bounds, shallow and inconsistent PVs, preserve promotions", () => {
  assert.equal(parseSearch(lines("a7a8n", "mate 2")).get(9).value, 2)
  for (const data of [
    lines("e2e4", "cp 30", 6),
    lines("e2e4", "cp 50 lowerbound"),
    [...lines("e2e4", "cp 30"), "bestmove d2d4"],
  ])
    assert.equal(parseSearch(data).size, 0)
})
test("black losses use the same root and matching depth", async () => {
  const board = new Chess()
  const history = [board.move("e4"), board.move("f6")]
  const result = await reviewMove(
    {
      analyse: async (moves, _, only) => {
        assert.deepEqual(moves, ["e2e4"])
        if (only) {
          assert.equal(only, "f7f6")
          return lines(only, "mate -3")
        }
        return [lines("c7c5", "cp 5")[0], ...lines("c7c5", "cp 20", 10)]
      },
    },
    history,
    1,
    signal,
  )
  assert.equal(result.quality, "Blunder")
  assert.equal(result.best.depth, 9)
  assert.equal(classify(result.played, { ...result.played, value: -4, pv: ["a7a6"] }), "Good")
})
test("terminal mate needs no reply search", async () => {
  const board = new Chess()
  const moves = ["f3", "e5", "g4", "Qh4#"].map((m) => board.move(m))
  const report = await reviewMove({ analyse: async () => [] }, moves, 3, signal)
  assert.equal(report.quality, "Best")
  assert.equal(report.played.value, 1)
})

test("review leaves the source history intact and handles forced moves", async () => {
  const game = new Chess("7k/8/5K2/8/8/8/8/7R b - - 0 1")
  const history = [game.move("Kg8")]
  const original = JSON.stringify(history)
  const result = await reviewMove({ analyse: async () => lines("h8g8", "cp -500") }, history, 0, signal)
  assert.equal(result.quality, "Forced")
  assert.equal(JSON.stringify(history), original)
})
test("no classification for mismatched iterations and no work after abort", async () => {
  const game = new Chess()
  const history = [game.move("a3")]
  const engine = {
    analyse: async (_, signal, only) => (only ? lines(only, "cp -300", 8) : lines("e2e4", "cp 60", 10)),
  }
  assert.equal((await reviewMove(engine, history, 0, signal)).quality, "Unclear")
  await assert.rejects(reviewMove(engine, history, 0, AbortSignal.abort()), { name: "AbortError" })
})

test("after-move labels count remaining moves by the mating side", () => {
  const report = value => ({ played: { unit: "mate", value } })
  assert.equal(evaluationLabel(report(3), true, false), "Black mates in 2")
  assert.equal(evaluationLabel(report(-3), true, false), "White mates in 3")
  assert.equal(evaluationLabel(report(1), false, true), "Checkmate")
})
