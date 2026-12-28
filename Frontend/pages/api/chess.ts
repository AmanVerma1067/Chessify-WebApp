import type { NextApiRequest, NextApiResponse } from "next"
import { Chess } from "chess.js"
import { parseUci, replay } from "@/lib/chess/game"

import { isDifficulty } from "@/lib/engine/worker"

export const config = { api: { bodyParser: { sizeLimit: "128kb" } } }

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  function fail(status: number, code: string) {
    if (!res.destroyed) res.status(status).json({ error: { code } })
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST")
    return fail(405, "method_not_allowed")
  }
  const { fen, moves, difficulty = "Balanced" } = req.body ?? {}
  if (!isDifficulty(difficulty)) return fail(400, "invalid_difficulty")
  if (
    typeof fen !== "string" ||
    fen.length > 128 ||
    (moves !== undefined && (!Array.isArray(moves) || moves.length > 12000))
  )
    return fail(400, "invalid_position")
  let board: Chess
  try {
    board = moves ? replay(moves).game : new Chess(fen)
    if (board.fen() !== new Chess(fen).fen()) return fail(400, "history_mismatch")
    if (board.isGameOver()) return fail(422, "game_over")
  } catch {
    return fail(400, "invalid_position")
  }
  const url = process.env.FLASK_URL
  if (!url) return fail(503, "fallback_unconfigured")
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timer = setTimeout(abort, 6000)
  res.once("close", abort)
  try {
    const response = await fetch(url.replace(/\/$/, "") + "/get_bot_move", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fen, moves, difficulty }),
      signal: controller.signal,
      redirect: "error",
    })
    if (!response.ok) {
      if (response.status === 400 || response.status === 422) return fail(response.status, "invalid_position")
      return fail(503, "fallback_unavailable")
    }
    const { move, new_fen, source } = await response.json()
    const played = board.move(parseUci(move))
    if (
      played.lan !== move ||
      typeof new_fen !== "string" ||
      board.fen() !== new Chess(new_fen).fen() ||
      !["book", "stockfish", "minimax"].includes(source)
    )
      return fail(502, "invalid_engine_response")
    if (!res.destroyed) res.status(200).json({ move, new_fen: board.fen(), source })
  } catch {
    if (controller.signal.aborted) return fail(504, "fallback_timeout")
    return fail(502, "fallback_failed")
  } finally {
    clearTimeout(timer)
    res.off("close", abort)
  }
}
