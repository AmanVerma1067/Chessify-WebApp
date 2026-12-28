import type { Color, Move, PieceSymbol } from "chess.js"
import type { Result } from "./chess/game"

const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
}

const PIECE_NAME: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
}

export interface BotMessage {
  id: string
  text: string
  tag?: string
}

type Phase = "opening" | "middlegame" | "endgame"

function pick<T>(templates: readonly T[], seed: number): T {
  return templates[Math.abs(seed) % templates.length]
}

function hashSeed(text: string, index: number): number {
  let h = index * 31
  for (let i = 0; i < text.length; i++) {
    h = (h * 33 + text.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

function inferPhase(ply: number, captures: number, queensCaptured: number): Phase {
  if (ply <= 10 && captures <= 2) return "opening"
  if (captures >= 14 || (queensCaptured >= 2 && captures >= 8) || ply >= 60) return "endgame"
  return "middlegame"
}

const OPENING_TEMPLATES = [
  "Developing steadily.",
  "Keeping the opening flexible.",
  "Getting pieces into the game.",
  "Building up the position.",
] as const

const MIDDLEGAME_TEMPLATES = [
  "Looking for activity in the middlegame.",
  "Let's see how this shape plays out.",
  "Keeping an eye on the board.",
  "Continuing the plan from here.",
] as const

const ENDGAME_TEMPLATES = [
  "Every move matters in the endgame.",
  "Simplifying toward the finish.",
  "Careful maneuvering now.",
  "Endgame territory — precision counts.",
] as const

const CAPTURE_TEMPLATES = [
  (piece: string) => `Taking your ${piece}.`,
  (piece: string) => `Off comes the ${piece}.`,
  (piece: string) => `I'll trade for that ${piece}.`,
] as const

const CHECK_TEMPLATES = [
  "Check — your king has to respond.",
  "That's check.",
  "Check to your king.",
] as const

const CASTLE_SHORT = [
  "Castling kingside to tuck the king away.",
  "Connecting the rooks with kingside castling.",
] as const

const CASTLE_LONG = [
  "Castling queenside to bring the rook into play.",
  "Going long — queenside castle.",
] as const

export function buildBotResultMessage(result: Result): string {
  switch (result.reason) {
    case "checkmate":
      return result.winner === "b"
        ? "Checkmate. Good game — want to try another round?"
        : "Checkmate — well played. You found the finish."
    case "resignation":
      return result.winner === "b"
        ? "Resignation accepted. Ready whenever you want a fresh game."
        : "Good game."
    case "timeout":
      return result.winner === "b"
        ? "Time ran out for White. Ready for another game?"
        : "My clock hit zero — nicely managed on time."
    case "stalemate":
      return "Stalemate — a draw by no legal moves."
    case "threefold_repetition":
      return "Draw by threefold repetition."
    case "fifty_move_rule":
      return "Draw by the fifty-move rule."
    case "insufficient_material":
      return "Draw — neither side has enough material left to mate."
    case "abandoned":
      return "Game ended."
  }
}

export function buildBotMessages(
  history: readonly Pick<Move, "color" | "san" | "lan" | "captured" | "promotion" | "flags">[],
  result: Result | null,
  currentTurn: Color,
  inCheck: boolean,
): BotMessage[] {
  const messages: BotMessage[] = [
    {
      id: "intro",
      text: "Hey! I'm Ami. Ready whenever you are — you have White.",
    },
  ]

  let materialDiff = 0 // positive = White ahead, negative = Black ahead
  let captures = 0
  let queensCaptured = 0
  let lastPhase: Phase = "opening"
  let lastMaterialMentionPly = -10

  for (let i = 0; i < history.length; i++) {
    const move = history[i]
    const ply = i + 1

    if (move.captured) {
      captures++
      if (move.captured === "q") queensCaptured++
      const val = PIECE_VALUE[move.captured]
      materialDiff += move.color === "w" ? val : -val
    }
    if (move.promotion) {
      const gain = PIECE_VALUE[move.promotion] - 1
      materialDiff += move.color === "w" ? gain : -gain
    }

    const phase = inferPhase(ply, captures, queensCaptured)
    const phaseChanged = phase !== lastPhase
    lastPhase = phase

    if (move.color !== "b") continue

    const seed = hashSeed(move.lan, ply)
    const givesCheck = move.san.includes("+") && !move.san.includes("#")
    const givesMate = move.san.includes("#")

    if (givesMate) {
      // Handled cleanly by the terminal result message below.
      continue
    }

    let text: string | null = null
    let tag: string | undefined

    if (move.promotion) {
      text = `Promoting to a ${PIECE_NAME[move.promotion]}.`
      tag = "Promotion"
    } else if (givesCheck) {
      text = pick(CHECK_TEMPLATES, seed)
      tag = "Check"
    } else if (move.flags.includes("k")) {
      text = pick(CASTLE_SHORT, seed)
      tag = "Castling"
    } else if (move.flags.includes("q")) {
      text = pick(CASTLE_LONG, seed)
      tag = "Castling"
    } else if (move.captured) {
      const capturedName = PIECE_NAME[move.captured]
      const isEnPassant = move.flags.includes("e")
      text = isEnPassant
        ? "Taking en passant."
        : pick(CAPTURE_TEMPLATES, seed)(capturedName)
      tag = "Capture"
    } else if (phaseChanged) {
      text =
        phase === "endgame"
          ? "Moving into the endgame now."
          : "We're into the middlegame now."
      tag = phase === "endgame" ? "Endgame" : "Middlegame"
    } else if (Math.abs(materialDiff) >= 3 && ply - lastMaterialMentionPly >= 12) {
      lastMaterialMentionPly = ply
      text =
        materialDiff < 0
          ? `Up by ${Math.abs(materialDiff)} in material — staying focused.`
          : `Down ${materialDiff} in material, so I'm looking for counterplay.`
      tag = "Material"
    } else if (ply <= 2 || ply % 4 === 0) {
      const templates =
        phase === "opening"
          ? OPENING_TEMPLATES
          : phase === "endgame"
            ? ENDGAME_TEMPLATES
            : MIDDLEGAME_TEMPLATES
      text = pick(templates, seed)
      tag = phase === "opening" ? "Opening" : phase === "endgame" ? "Endgame" : undefined
    }

    if (text) {
      messages.push({
        id: `${ply}:${move.lan}`,
        text: `${move.san} — ${text}`,
        tag,
      })
    }
  }

  if (result) {
    messages.push({
      id: `result:${result.reason}:${result.winner ?? "draw"}`,
      text: buildBotResultMessage(result),
      tag: "Result",
    })
  } else if (inCheck && currentTurn === "b") {
    messages.push({
      id: `check:${history.length}`,
      text: "My king is in check — finding a legal reply.",
      tag: "Check",
    })
  }

  return messages.slice(-8)
}
