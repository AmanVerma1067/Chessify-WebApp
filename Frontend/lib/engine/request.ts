import { parseUci, remaining, type Match } from "@/lib/chess/game"
import type { StockfishWorker, Difficulty } from "./worker"

export async function requestMove(
  match: Match,
  engine: StockfishWorker | null,
  signal: AbortSignal,
  difficulty: Difficulty,
  onFallback: () => void,
) {
  const moves = match.history.map((move) => move.lan)
  const legal = match.game.moves({ verbose: true })
  const validate = (uci: string) => {
    if (!legal.some((m) => m.lan === uci)) throw Error("Invalid engine move")
    return parseUci(uci)
  }
  if (engine) {
    try {
      const budget = Math.max(1, Math.min(350, Math.floor(remaining(match, Date.now()).b / 10)))
      return validate(await engine.search(moves, budget, signal, difficulty))
    } catch {
      engine.close()
      signal.throwIfAborted()
    }
  }
  signal.throwIfAborted()
  onFallback()
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal.addEventListener("abort", cancel, { once: true })
  const timer = setTimeout(cancel, 7000)
  try {
    const response = await fetch("/api/chess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fen: match.game.fen(), moves, difficulty }),
      signal: controller.signal,
    })
    if (!response.ok) throw Error("Move unavailable")
    return validate((await response.json()).move)
  } finally {
    clearTimeout(timer)
    signal.removeEventListener("abort", cancel)
  }
}
