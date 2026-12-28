"use client"

import type { Color, PieceSymbol } from "chess.js"
import { useGame } from "@/components/game-context"
import { AmiAvatar, AmiStrengthDisclosure, HumanAvatar } from "@/components/player-avatars"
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

  const isAiOpponent = gameType === "ai" && !isWhite
  const isAiHuman = gameType === "ai" && isWhite
  const isSelf = assignedColor === side
  const isDisconnectedOpponent =
    gameType === "pvp" &&
    phase === "active" &&
    !opponentConnected &&
    assignedColor !== "spectator" &&
    !isSelf

  const displayName = isAiOpponent ? "Ami" : isAiHuman ? "You" : sideLabel

  const roleTag =
    gameType === "ai"
      ? sideLabel
      : assignedColor === "spectator"
        ? null
        : isSelf
          ? "You"
          : "Opponent"

  return (
    <div
      data-player-bar={side}
      className={cn(
        "relative flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 transition-colors duration-200",
        isTurn
          ? isAiOpponent
            ? "border-teal-500/45 bg-surface-elevated"
            : "border-primary/45 bg-surface-elevated"
          : "border-line bg-surface-panel",
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {isAiOpponent ? <AmiAvatar /> : <HumanAvatar side={side} />}

        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold text-foreground">{displayName}</span>

          {roleTag && (
            <span className="inline-flex items-center gap-1 rounded bg-surface-hover px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn(
                  "h-2 w-2 rounded-full",
                  isWhite
                    ? "bg-[#f1f5f9] ring-1 ring-black/25"
                    : "bg-[#1e293b] ring-1 ring-white/40",
                )}
              />
              {roleTag}
            </span>
          )}

          {isAiOpponent && <AmiStrengthDisclosure />}

          {advantage > 0 && (
            <span
              className="font-mono text-xs font-semibold text-emerald-400 tabular-nums"
              aria-label={`${displayName} material advantage plus ${advantage}`}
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
              ? isAiOpponent
                ? "border-teal-500/40 bg-background text-foreground"
                : "border-primary/40 bg-background text-foreground"
              : "border-line bg-background/60 text-muted-foreground",
        )}
      >
        {formatTime(time)}
      </div>
    </div>
  )
}
