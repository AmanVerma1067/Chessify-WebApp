const { Chess } = require("chess.js")
const { randomUUID } = require("node:crypto")

const opposite = (side) => (side === "w" ? "b" : "w")

function boardResult(game) {
  if (game.isCheckmate()) return { reason: "checkmate", winner: opposite(game.turn()) }
  if (game.isStalemate()) return { reason: "stalemate", winner: null }
  if (game.isInsufficientMaterial()) return { reason: "insufficient_material", winner: null }
  if (game.isThreefoldRepetition()) return { reason: "threefold_repetition", winner: null }
  if (game.isDrawByFiftyMoves()) return { reason: "fifty_move_rule", winner: null }
  return null
}

class Room {
  constructor(code, whiteToken, now, store, initialMs = 600000) {
    this.code = code
    this.gameId = randomUUID()
    this.store = store
    this.game = new Chess()
    this.moves = []
    this.revision = 0
    this.phase = "waiting"
    this.result = null
    this.tokens = { w: whiteToken, b: null }
    this.players = { w: null, b: null }
    this.spectators = new Set()
    this.messages = []
    this.times = { w: initialMs, b: initialMs }
    this.lastActivity = now
    this.abandonAt = null
  }

  join(token, socketId, now) {
    let role = "spectator"
    if (this.tokens.w === token) role = "w"
    else if (this.tokens.b === token) role = "b"
    else if (this.phase === "waiting" && !this.tokens.b) {
      role = "b"
      this.tokens.b = token
    }
    const previous = this.players[role]
    if (role === "spectator") this.spectators.add(socketId)
    else {
      this.players[role] = socketId
      this.abandonAt = null
    }
    if (this.phase === "waiting" && this.players.w && this.players.b) {
      this.phase = "active"
      this.startedAt = now
      this.revision++
      this.store.recordGameStart(this.gameId)
    }
    this.lastActivity = now
    return { role, previous }
  }

  leave(id, now) {
    this.spectators.delete(id)
    for (const side of ["w", "b"]) {
      if (this.players[side] === id) this.players[side] = null
    }
    if (this.phase === "active" && !this.players.w && !this.players.b) {
      this.abandonAt ??= now + 90000
    }
    this.lastActivity = now
  }

  remaining(now) {
    if (this.phase !== "active") return { ...this.times }
    const side = this.game.turn()
    return { ...this.times, [side]: Math.max(0, this.times[side] - Math.max(0, now - this.startedAt)) }
  }

  finish(result, now) {
    if (this.phase !== "active") return
    this.times = this.remaining(now)
    this.phase = "finished"
    this.lastActivity = now
    this.result = result
    this.revision++
    const outcome =
      result.reason === "abandoned"
        ? "aborted"
        : result.winner === "w"
          ? "1-0"
          : result.winner === "b"
            ? "0-1"
            : "1/2-1/2"
    this.store.recordGameEnd(this.gameId, outcome, result.reason)
  }

  // Settle deadlines on input as well as on the periodic sweep. Whichever
  // deadline came first wins, even when the event loop wakes up late.
  settle(now) {
    if (this.phase !== "active") return false
    const side = this.game.turn()
    const timeout = this.startedAt + this.times[side]
    if (this.abandonAt !== null && this.abandonAt < timeout && now >= this.abandonAt) {
      this.finish({ reason: "abandoned", winner: null }, this.abandonAt)
    } else if (now >= timeout) {
      this.finish({ reason: "timeout", winner: opposite(side) }, timeout)
    } else return false
    return true
  }

  act(id, action, payload, now) {
    const side = this.players.w === id ? "w" : this.players.b === id ? "b" : null
    if (!side) return "Spectators cannot play"
    if (this.phase !== "active") return "Game is not active"
    if (payload.gameId !== this.gameId || payload.revision !== this.revision) return "Position changed"
    if (action === "resign") {
      this.finish({ reason: "resignation", winner: opposite(side) }, now)
      return null
    }
    if (this.game.turn() !== side) return "Out of turn"
    const { from, to, promotion } = payload
    if (
      ![from, to].every((s) => typeof s === "string" && /^[a-h][1-8]$/.test(s)) ||
      (promotion !== undefined && !["q", "r", "b", "n"].includes(promotion))
    )
      return "Invalid move"
    const legal = this.game
      .moves({ square: from, verbose: true })
      .find((move) => move.to === to && move.promotion === promotion)
    if (!legal) return "Illegal move or missing promotion"
    this.times = this.remaining(now)
    this.startedAt = now
    const move = this.game.move(legal)
    this.moves.push(move.lan)
    this.revision++
    this.store.recordMove(this.gameId, this.moves.length, move.san, this.game.fen(), this.times[side])
    const result = boardResult(this.game)
    if (result) this.finish(result, now)
    return null
  }

  snapshot(now) {
    return {
      roomId: this.code,
      gameId: this.gameId,
      revision: this.revision,
      phase: this.phase,
      result: this.result,
      moves: this.moves.slice(),
      fen: this.game.fen(),
      lastMove: this.moves.at(-1) ?? null,
      times: this.remaining(now),
      serverNow: now,
      connected: { w: !!this.players.w, b: !!this.players.b },
      spectatorCount: this.spectators.size,
    }
  }
}
module.exports = { Room }
