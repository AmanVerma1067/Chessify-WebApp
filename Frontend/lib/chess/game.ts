import { Chess, type Color, type Move, type Square } from "chess.js"

export type GameMode = "blitz" | "rapid" | "practice" | "unlimited"
export type Promotion = "q" | "r" | "b" | "n"
export type MoveInput = { from: Square; to: Square; promotion?: Promotion }
export type Result = {
  reason:
    | "checkmate"
    | "stalemate"
    | "insufficient_material"
    | "threefold_repetition"
    | "fifty_move_rule"
    | "resignation"
    | "timeout"
    | "abandoned"
  winner: Color | null
}
export type Times = Record<Color, number>
export type Match = {
  game: Chess
  history: Move[]
  before: Times[]
  mode: GameMode
  times: Times
  startedAt: number | null
  result: Result | null
}

export function newMatch(mode: GameMode, now: number): Match {
  const ms = { blitz: 300000, rapid: 600000, practice: 900000, unlimited: Infinity }[mode]
  return {
    game: new Chess(),
    history: [],
    before: [],
    mode,
    times: { w: ms, b: ms },
    startedAt: mode === "unlimited" ? null : now,
    result: null,
  }
}

export function boardResult(game: Chess): Result | null {
  if (game.isCheckmate()) return { reason: "checkmate", winner: game.turn() === "w" ? "b" : "w" }
  if (game.isStalemate()) return { reason: "stalemate", winner: null }
  if (game.isInsufficientMaterial()) return { reason: "insufficient_material", winner: null }
  if (game.isThreefoldRepetition()) return { reason: "threefold_repetition", winner: null }
  if (game.isDrawByFiftyMoves()) return { reason: "fifty_move_rule", winner: null }
  return null
}

export function describeResult(result: Result) {
  const reason = result.reason.replaceAll("_", " ")
  if (result.winner) return (result.winner === "w" ? "White" : "Black") + " wins by " + reason
  return result.reason === "abandoned" ? "Game abandoned" : "Draw by " + reason
}

export function parseUci(uci: string): MoveInput {
  if (typeof uci !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw Error("Invalid move")
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: uci[4] as Promotion | undefined,
  }
}

export function replay(moves: readonly string[]) {
  const game = new Chess()
  const history = moves.map((uci) => {
    const move = game.move(parseUci(uci))
    if (move.lan !== uci) throw Error("Invalid promotion")
    return move
  })
  return { game, history }
}

export function remaining(match: Match, now: number): Times {
  const { times, startedAt, game } = match
  if (startedAt === null) return times
  const side = game.turn()
  return { ...times, [side]: Math.max(0, times[side] - Math.max(0, now - startedAt)) }
}

export function expire(match: Match, now: number): Match {
  const side = match.game.turn()
  const times = remaining(match, now)
  if (match.result || times[side] > 0) return match
  return { ...match, times, startedAt: null, result: { reason: "timeout", winner: side === "w" ? "b" : "w" } }
}

export function resign(match: Match, side: Color, now: number): Match {
  const current = expire(match, now)
  if (current.result) return current
  return {
    ...current,
    times: remaining(current, now),
    startedAt: null,
    result: { reason: "resignation", winner: side === "w" ? "b" : "w" },
  }
}

// Never mutate an instance exposed to React or an in-flight search.
export function play(match: Match, input: MoveInput, side: Color, now: number): Match {
  const current = expire(match, now)
  if (current.result || current.game.turn() !== side) return current
  const { game } = replay(match.history.map((move) => move.lan))
  let move: Move
  try {
    move = game.move(input)
    if (move.promotion !== input.promotion) return match
  } catch {
    return match
  }
  const times = remaining(match, now)
  const result = boardResult(game)
  return {
    ...match,
    game,
    result,
    history: [...match.history, move],
    times: match.mode === "practice" ? { ...times, [side]: times[side] + 10000 } : times,
    before: [...match.before, times],
    startedAt: result || match.mode === "unlimited" ? null : now,
  }
}

export function undoTurn(match: Match, now: number): Match {
  const current = expire(match, now)
  if (current.result || !current.history.length) return current
  const keep = current.history.length - (current.game.turn() === "w" ? 2 : 1)
  const history = current.history.slice(0, keep)
  return {
    ...current,
    ...replay(history.map((m) => m.lan)),
    before: current.before.slice(0, keep),
    times: current.before[keep],
    startedAt: current.mode === "unlimited" ? null : now,
  }
}
