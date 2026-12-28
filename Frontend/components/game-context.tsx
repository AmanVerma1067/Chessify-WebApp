"use client"

import { createContext, useContext, useMemo, useState, type ReactNode } from "react"
import type { Square } from "chess.js"
import { useAiMatch } from "@/hooks/use-ai-match"
import { useGameClock } from "@/hooks/use-game-clock"
import { useRoom } from "@/hooks/use-room"
import { describeResult, type Match, type Promotion } from "@/lib/chess/game"

type Mode = "ai" | "pvp"
type Selection = { game: Match["game"]; from: Square; to?: Square }

function useGameController(gameType: Mode, gameId?: string) {
  const pvp = gameType === "pvp"
  const ai = useAiMatch(!pvp)
  const room = useRoom(pvp ? gameId : undefined)
  const match = pvp ? room.match : ai.match
  const clocks = useGameClock(match, pvp ? undefined : ai.expireAt)
  const { game, history, result } = match
  const [reviewing, setReviewing] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const assignedColor = pvp ? room.role : "w"
  const phase = pvp ? room.phase : result ? "finished" : "active"
  const online = !pvp || room.connection === "online"
  const inCheck = game.inCheck()
  const status = result
    ? describeResult(result)
    : inCheck
      ? "Check"
      : phase === "waiting"
        ? "Waiting"
        : "Playing"
  const ready = phase === "active" && online && game.turn() === assignedColor && !room.pending
  const selectedPiece = ready && selection?.game === game ? selection.from : null
  const pendingPromotion = selectedPiece && selection?.to ? { from: selectedPiece, to: selection.to } : null
  const legalMoves = useMemo(
    () => (selectedPiece ? game.moves({ square: selectedPiece, verbose: true }) : []),
    [game, selectedPiece],
  )

  function selectPiece(from: Square | null) {
    if (!from) setSelection(null)
    else if (ready && !pendingPromotion && game.get(from)?.color === assignedColor)
      setSelection({ game, from })
  }

  function makeMove(from: Square, to: Square, promotion?: Promotion) {
    if (!ready || game.get(from)?.color !== assignedColor) return
    if (pendingPromotion && (from !== pendingPromotion.from || to !== pendingPromotion.to || !promotion))
      return
    const choices = game.moves({ square: from, verbose: true }).filter((move) => move.to === to)
    if (!choices.length) return
    if (choices[0].promotion && !promotion) {
      setSelection({ game, from, to })
      return
    }
    if (!choices.some((move) => move.promotion === promotion)) return
    setSelection(null)
    if (pvp) room.move({ from, to, promotion })
    else ai.move({ from, to, promotion })
  }

  const canUndo = !pvp && !result && history.length > 0
  const canResign = phase === "active" && online && assignedColor !== "spectator" && !room.pending
  return {
    reviewing: !pvp && !!result && reviewing,
    setReviewing,
    gameType,
    game,
    fen: game.fen(),
    history,
    currentMove: history.length,
    lastMove: history.at(-1),
    gameMode: match.mode,
    phase,
    result,
    inCheck,
    status,
    ...clocks,
    assignedColor,
    boardFlipped: pvp ? assignedColor === "b" : flipped,
    canMove: ready && !pendingPromotion,
    selectedPiece,
    legalMoves,
    makeMove,
    selectPiece,
    pendingPromotion,
    cancelPromotion: () => selectPiece(null),
    handlePromotion: (piece: Promotion) => {
      if (pendingPromotion) makeMove(pendingPromotion.from, pendingPromotion.to, piece)
    },
    canUndo,
    undoMove: () => {
      if (canUndo) ai.undo()
    },
    canResign,
    resignGame: () => {
      if (canResign) (pvp ? room : ai).resign()
    },
    resetGame: () => {
      if (!pvp) ai.restart()
    },
    setGameMode: (mode: Match["mode"]) => {
      if (!pvp) ai.restart(mode)
    },
    flipBoard: () => {
      if (!pvp) setFlipped((value) => !value)
    },
    difficulty: ai.difficulty,
    chooseDifficulty: ai.chooseDifficulty,
    botThinking: ai.thinking,
    usingFallback: ai.usingFallback,
    engineError: !pvp && ai.error && !result,
    retryEngine: ai.retry,
    roomId: gameId,
    connection: room.connection,
    roomError: room.error,
    pendingAction: room.pending,
    spectatorCount: room.count,
    opponentConnected: room.connected,
    pvpChatMessages: room.messages,
    sendChat: room.sendChat,
  }
}

export type GameContextValue = ReturnType<typeof useGameController>
export const GameContext = createContext<GameContextValue | null>(null)
export function useGame() {
  const context = useContext(GameContext)
  if (!context) throw Error("useGame must be used within a GameProvider")
  return context
}
export function GameProvider({
  children,
  mode = "ai",
  gameId,
}: {
  children: ReactNode
  mode?: Mode
  gameId?: string
}) {
  const value = useGameController(mode, gameId)
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}
