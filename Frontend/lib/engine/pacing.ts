import type { Move } from "chess.js"

const MIN_TARGET_MS = 600
const MAX_TARGET_MS = 2200

export interface PacingInput {
  ply: number
  remainingMs: number
  move: Pick<Move, "captured" | "promotion" | "san" | "flags">
  givesCheck: boolean
  isUnlimited: boolean
  pieceCount: number
  /** Deterministic override in [0, 1) for tests; defaults to Math.random(). */
  random?: number
}

/**
 * Returns the desired total presentation delay (in ms) from when Black's turn
 * began to when the move is shown. Callers subtract actual engine elapsed time.
 */
export function computeAiTargetDelayMs(input: PacingInput): number {
  const { ply, remainingMs, move, givesCheck, isUnlimited, pieceCount } = input
  const r = Math.min(0.9999, Math.max(0, input.random ?? Math.random()))

  // Skip pacing entirely under acute time pressure.
  if (!isUnlimited && remainingMs <= 15_000) return 0

  const isTactical =
    Boolean(move.captured) ||
    Boolean(move.promotion) ||
    givesCheck ||
    move.flags.includes("k") ||
    move.flags.includes("q")

  let min: number
  let max: number
  if (ply < 8 && !isTactical) {
    // Quick, crisp opening tempo.
    min = 600
    max = 1050
  } else if (isTactical) {
    // Slightly longer pause on captures, checks, castling, or promotions.
    min = 1050
    max = 2050
  } else if (pieceCount <= 12) {
    // Thoughtful endgame cadence.
    min = 750
    max = 1450
  } else {
    // Standard middlegame cadence.
    min = 850
    max = 1600
  }

  let target = Math.round(min + r * (max - min))
  target = Math.max(MIN_TARGET_MS, Math.min(MAX_TARGET_MS, target))

  if (!isUnlimited) {
    // Shorten under moderate time pressure and never burn close to flagging.
    if (remainingMs <= 45_000) {
      target = Math.min(target, Math.max(0, Math.round(remainingMs * 0.025)))
    }
    target = Math.min(target, Math.max(0, remainingMs - 2_000))
  }

  return target
}

export function remainingWaitMs(targetDelayMs: number, elapsedMs: number): number {
  return Math.max(0, Math.round(targetDelayMs - Math.max(0, elapsedMs)))
}
