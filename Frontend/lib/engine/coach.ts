import { Chess, type Move } from "chess.js"
import type { Report } from "./analysis"

const names = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" }

export function guidance(move: Move) {
  if (move.san.endsWith("#")) return "Look for a check that leaves no escape."
  if (move.san.endsWith("+")) return "Which checks force a response?"
  if (move.promotion) return "Look for a way to promote."
  if (move.captured) return "Compare captures and possible recaptures."
  if (move.isKingsideCastle() || move.isQueensideCastle())
    return "Can you shelter your king and activate a rook?"
  if (["e4", "d4", "e5", "d5"].includes(move.to)) return "Look for a way to occupy the centre."
  if (move.piece === "n" || move.piece === "b") return "Look for a better square for a minor piece."
  return "Consider improving the position of a " + names[move.piece] + "."
}

export function hint(move: Move, level: number) {
  if (level === 1) return guidance(move)
  if (level === 2) return "Look at the " + names[move.piece] + " on " + move.from + "."
  return "Try " + move.san + "."
}

export function explain(move: Move, report: Report) {
  const best = new Chess(move.before).moves({ verbose: true }).find((m) => m.lan === report.best?.pv[0])
  if (!best) return
  if (move.san.endsWith("+") && move.piece === "n") {
    const after = new Chess(move.after)
    const target = after
      .board()
      .flat()
      .find(
        (p) =>
          p &&
          p.color !== move.color &&
          (p.type === "q" || p.type === "r") &&
          after.attackers(p.square, move.color).includes(move.to),
      )
    const king = after
      .board()
      .flat()
      .find((p) => p?.type === "k" && p.color !== move.color)
    if (target && king && after.attackers(king.square, move.color).includes(move.to))
      return move.san + " forks the king and " + names[target.type] + " on " + target.square + "."
  }
  if (!["Mistake", "Blunder", "Inaccuracy"].includes(report.quality)) return
  if (best.san.endsWith("#")) return "You had mate in one with " + best.san + "."
  const reply = new Chess(move.after).moves({ verbose: true }).find((m) => m.lan === report.played?.pv[1])
  if (reply?.san.endsWith("#")) return move.san + " allowed mate with " + reply.san + "."
  if (
    reply?.captured &&
    reply.captured !== "p" &&
    !new Chess(reply.after).moves({ verbose: true }).some((m) => m.to === reply.to)
  )
    return (
      "After " +
      move.san +
      ", " +
      reply.san +
      " could take your " +
      names[reply.captured] +
      " without a direct recapture."
    )
  if (best.captured)
    return (
      "Instead of " + move.san + ", consider taking the " + names[best.captured] + " with " + best.san + "."
    )
  return report.quality + " · Compare " + move.san + " with " + best.san + ". " + guidance(best)
}
