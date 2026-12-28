import { Chess, type Move } from "chess.js"
import type { StockfishWorker } from "./worker"

export type Evaluation = { unit: "cp" | "mate"; value: number; pv: string[]; depth: number }
export type Report = {
  quality: "Forced" | "Best" | "Good" | "Inaccuracy" | "Mistake" | "Blunder" | "Unclear"
  best?: Evaluation
  played?: Evaluation
}

export function parseSearch(lines: string[]) {
  const move = lines.at(-1)?.match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)\b/)?.[1]
  const scores = new Map<number, Evaluation>()
  for (const line of lines) {
    if (/upperbound|lowerbound/.test(line)) continue
    const info = line.match(/^info depth (\d+) .*?score (cp|mate) (-?\d+) .*?\bpv (.+)$/)
    if (!info) continue
    const depth = Number(info[1])
    const pv = info[4].trim().split(/\s+/)
    if (depth < 7 || pv[0] !== move || (info[2] === "mate" && Number(info[3]) === 0)) continue
    scores.set(depth, { depth, unit: info[2] as Evaluation["unit"], value: Number(info[3]), pv })
  }
  return scores
}

export function score(evaluation: Evaluation) {
  return evaluation.unit === "mate" ? Math.sign(evaluation.value) * 100000 : evaluation.value
}

export function classify(best: Evaluation, played: Evaluation): Report["quality"] {
  if (best.depth !== played.depth || best.depth < 7) return "Unclear"
  if (best.pv[0] === played.pv[0]) return "Best"
  const loss = score(best) - score(played)
  if (loss < -60) return "Unclear"
  if (best.unit === "mate" && best.value > 0 && played.unit === "cp" && played.value >= 300) return "Good"
  return loss >= 250 ? "Blunder" : loss >= 120 ? "Mistake" : loss >= 60 ? "Inaccuracy" : "Good"
}

type Engine = Pick<StockfishWorker, "analyse">

export async function suggestion(engine: Engine, history: Move[], signal: AbortSignal) {
  const game = new Chess(history.at(-1)?.after)
  if (game.isGameOver()) return
  const scores = parseSearch(
    await engine.analyse(
      history.map((m) => m.lan),
      signal,
    ),
  )
  const best = scores.get(Math.max(...scores.keys()))
  if (best) return game.moves({ verbose: true }).find((m) => m.lan === best.pv[0])
}

// Both searches start at the same root. Match exact iterations, including
// the PV's first move, so a partial final iteration cannot change the label.
export async function reviewMove(
  engine: Engine,
  history: Move[],
  index: number,
  signal: AbortSignal,
  repetition = false,
): Promise<Report> {
  signal.throwIfAborted()
  const move = history[index]
  const legal = new Chess(move.before).moves({ verbose: true })
  const moves = history.slice(0, index).map((m) => m.lan)
  const free = parseSearch(await engine.analyse(moves, signal))
  const forced = legal.length === 1
  const after = new Chess(move.after)
  const terminal = after.isGameOver() || repetition
  const playedScores =
    terminal || forced || !free.size || free.values().next().value?.pv[0] === move.lan
      ? free
      : parseSearch(await engine.analyse(moves, signal, move.lan))
  signal.throwIfAborted()
  const depth = Math.max(...[...free.keys()].filter((d) => playedScores.has(d)))
  const best = free.get(depth)
  const played: Evaluation | undefined = terminal
    ? {
        depth: best?.depth ?? 0,
        unit: after.isCheckmate() ? "mate" : "cp",
        value: after.isCheckmate() ? 1 : 0,
        pv: [move.lan],
      }
    : playedScores.get(depth)
  if (!best || !legal.some((m) => m.lan === best.pv[0]) || played?.pv[0] !== move.lan)
    return {
      quality: forced ? "Forced" : after.isCheckmate() ? "Best" : "Unclear",
      played: terminal ? played : undefined,
    }
  return { best, played, quality: forced ? "Forced" : after.isCheckmate() ? "Best" : classify(best, played) }
}

export function evaluationLabel(report: Report | undefined, black: boolean, mate: boolean) {
  if (mate) return "Checkmate"
  const evaluation = report?.played
  if (!evaluation) return "—"
  const value = evaluation.value * (black ? -1 : 1)
  if (evaluation.unit === "mate") {
    // The root score counts the move just played if the mover is delivering mate.
    const remaining = Math.abs(value) - (evaluation.value > 0 ? 1 : 0)
    if (remaining <= 0) return "—"
    return (value > 0 ? "White" : "Black") + " mates in " + remaining
  }
  return (value > 0 ? "+" : "") + (value / 100).toFixed(2)
}
