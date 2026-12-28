"use client"

import type { Color, PieceSymbol } from "chess.js"
import { useGame } from "@/components/game-context"
import { cn, formatTime } from "@/lib/utils"

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
}

export function computeMaterial(board: ReturnType<ReturnType<typeof useGame>["game"]["board"]>) {
  let white = 0
  let black = 0
  for (const row of board) {
    for (const square of row) {
      if (!square) continue
      const value = PIECE_VALUES[square.type]
      if (square.color === "w") white += value
      else black += value
    }
  }
  return { white, black, diff: white - black }
}

interface PlayerBarProps {
  side: Color
}

export default function MaterialDisplay({ side }: PlayerBarProps) {
  const {
    game,
    gameType,
    gameMode,
    assignedColor,
    phase,
    timeWhite,
    timeBlack,
    inCheck,
    opponentConnected,
  } = useGame()

  const isWhite = side === "w"
  const sideLabel = isWhite ? "White" : "Black"
  const time = isWhite ? timeWhite : timeBlack
  const isTurn = phase === "active" && game.turn() === side
  const isLowTime = gameMode !== "unlimited" && time < 30 && phase === "active"
  const isSideInCheck = inCheck && game.turn() === side && phase === "active"

  const { diff } = computeMaterial(game.board())
  const advantage = isWhite ? diff : -diff

  const isSelf = assignedColor === side
  const isDisconnectedOpponent =
    gameType === "pvp" &&
    phase === "active" &&
    !opponentConnected &&
    assignedColor !== "spectator" &&
    !isSelf

  const roleTag =
    gameType === "ai"
      ? side === "w"
        ? "You"
        : "Stockfish"
      : assignedColor === "spectator"
        ? null
        : isSelf
          ? "You"
          : "Opponent"

  return (
    <div
      data-player-bar={side}
      className={cn(
        "flex items-center justify-between gap-3 rounded-lg border px-3 py-2 transition-colors duration-200",
        isTurn
          ? "border-primary/45 bg-surface-elevated"
          : "border-line bg-surface-panel",
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border",
            isWhite
              ? "border-white/25 bg-[#eef2f6] text-[#11161d]"
              : "border-line-strong bg-[#1b212a] text-[#eef2f6]",
          )}
        >
          <span
            className={cn(
              "h-3 w-3 rounded-full",
              isWhite ? "bg-[#11161d]/15 ring-1 ring-[#11161d]/30" : "bg-white/20 ring-1 ring-white/30",
            )}
          />
        </span>

        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm font-semibold text-foreground">{sideLabel}</span>
          {roleTag && (
            <span className="rounded bg-surface-hover px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              {roleTag}
            </span>
          )}
          {advantage > 0 && (
            <span
              className="font-mono text-xs font-semibold text-emerald-400 tabular-nums"
              aria-label={`${sideLabel} material advantage plus ${advantage}`}
            >
              +{advantage}
            </span>
          )}
          {isSideInCheck && (
            <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-red-400">
              Check
            </span>
          )}
          {isDisconnectedOpponent && (
            <span className="text-[11px] font-medium text-amber-400">
              Disconnected
            </span>
          )}
        </div>
      </div>

      <div
        aria-label={`${sideLabel} clock`}
        className={cn(
          "flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-md border px-2.5 font-mono text-base font-bold tracking-tight tabular-nums sm:min-w-[86px] sm:text-lg",
          isLowTime
            ? "border-red-500/60 bg-red-950/60 text-red-300"
            : isTurn
              ? "border-primary/40 bg-background text-foreground"
              : "border-line bg-background/60 text-muted-foreground",
        )}
      >
        {formatTime(time)}
      </div>
    </div>
  )
}
