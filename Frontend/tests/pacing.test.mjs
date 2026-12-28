import test from "node:test"
import assert from "node:assert/strict"
import { computeAiTargetDelayMs, remainingWaitMs } from "../lib/engine/pacing.ts"

const quietMove = { captured: undefined, promotion: undefined, san: "Nf6", flags: "n" }
const captureMove = { captured: "p", promotion: undefined, san: "Nxe4", flags: "c" }

test("pacing bounds opening, middlegame, tactical and endgame moves", () => {
  const openMin = computeAiTargetDelayMs({
    ply: 2,
    remainingMs: 600_000,
    move: quietMove,
    givesCheck: false,
    isUnlimited: false,
    pieceCount: 32,
    random: 0,
  })
  const openMax = computeAiTargetDelayMs({
    ply: 2,
    remainingMs: 600_000,
    move: quietMove,
    givesCheck: false,
    isUnlimited: false,
    pieceCount: 32,
    random: 0.99,
  })
  assert.ok(openMin >= 600 && openMax <= 2200)
  assert.ok(openMax < 1100)

  const tactical = computeAiTargetDelayMs({
    ply: 16,
    remainingMs: 600_000,
    move: captureMove,
    givesCheck: true,
    isUnlimited: false,
    pieceCount: 24,
    random: 0.8,
  })
  assert.ok(tactical >= 1050 && tactical <= 2200)

  const endgame = computeAiTargetDelayMs({
    ply: 52,
    remainingMs: 300_000,
    move: quietMove,
    givesCheck: false,
    isUnlimited: false,
    pieceCount: 8,
    random: 0.5,
  })
  assert.ok(endgame >= 750 && endgame <= 1450)
})

test("time pressure shortens or skips delay, unlimited preserves pacing", () => {
  assert.equal(
    computeAiTargetDelayMs({
      ply: 20,
      remainingMs: 12_000,
      move: captureMove,
      givesCheck: true,
      isUnlimited: false,
      pieceCount: 20,
      random: 0.9,
    }),
    0,
  )

  const low = computeAiTargetDelayMs({
    ply: 20,
    remainingMs: 30_000,
    move: captureMove,
    givesCheck: false,
    isUnlimited: false,
    pieceCount: 20,
    random: 0.9,
  })
  assert.ok(low <= 750)

  const unlimited = computeAiTargetDelayMs({
    ply: 20,
    remainingMs: Infinity,
    move: quietMove,
    givesCheck: false,
    isUnlimited: true,
    pieceCount: 22,
    random: 0.5,
  })
  assert.ok(unlimited >= 850 && unlimited <= 1600)
})

test("remainingWaitMs subtracts actual calculation time", () => {
  assert.equal(remainingWaitMs(1200, 350), 850)
  assert.equal(remainingWaitMs(1200, 1500), 0)
  assert.equal(remainingWaitMs(0, 10), 0)
})
