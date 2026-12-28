"use client"

import { MotionConfig } from "framer-motion"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"
import { TouchBackend } from "react-dnd-touch-backend"
import { AlertTriangle, ChartNoAxesColumn, GraduationCap, Loader2, WifiOff } from "lucide-react"
import { useMediaQuery } from "@/hooks/use-media-query"
import RoomStatus from "@/components/room-status"
import Navbar from "@/components/navbar"
import Chessboard from "@/components/chessboard"
import RightPanel from "@/components/right-panel"
import Footer from "@/components/footer"
import PlayerBar from "@/components/material-display"
import { GameProvider, useGame } from "@/components/game-context"
import GameStatusPopup from "@/components/game-status-popup"
import PromotionDialog from "@/components/promotion-dialog"
import { GameSoundEffects } from "@/components/sound-effects"
import { cn } from "@/lib/utils"

import dynamic from "next/dynamic"
import { useState } from "react"
import CoachBoard from "./coach-board"

const Review = dynamic(() => import("./review"))

interface ChessGameProps {
  mode?: "ai" | "pvp"
  gameId?: string
  onHome?: () => void
}

function ChessGameContent({ onHome }: ChessGameProps) {
  const [coach, setCoach] = useState(false)
  const isMobile = useMediaQuery("(max-width: 768px)")
  const backend = isMobile ? TouchBackend : HTML5Backend

  const {
    reviewing,
    setReviewing,
    history,
    result,
    inCheck,
    difficulty,
    chooseDifficulty,
    engineError,
    retryEngine,
    usingFallback,
    botThinking,
    pendingPromotion,
    handlePromotion,
    cancelPromotion,
    game,
    gameType,
    boardFlipped,
    assignedColor,
    phase,
    connection,
    roomError,
    opponentConnected,
    spectatorCount,
    status,
    pendingAction,
  } = useGame()

  if (gameType === "pvp" && (phase === "waiting" || connection === "failed")) {
    return <RoomStatus />
  }

  if (reviewing) return <DndProvider backend={backend}><Review /></DndProvider>

  const topSide = boardFlipped ? "w" : "b"
  const bottomSide = boardFlipped ? "b" : "w"
  const currentTurn = game.turn()
  const isMyTurn = gameType === "pvp" && assignedColor === currentTurn && phase === "active"
  const turnLabel = currentTurn === "w" ? "White" : "Black"

  const pvpStatusText =
    phase === "finished"
      ? status
      : pendingAction
        ? "Confirming…"
        : assignedColor === "spectator"
          ? `${turnLabel}'s turn`
          : isMyTurn
            ? "Your Turn"
            : "Opponent's Turn"

  const roleBadge =
    assignedColor === "w"
      ? "You: White"
      : assignedColor === "b"
        ? "You: Black"
        : "Spectating"

  return (
    <DndProvider backend={backend}>
      <div className="flex min-h-dvh flex-col bg-surface text-foreground">
        <Navbar onHome={onHome} />

        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 px-2.5 pb-5 pt-2.5 sm:gap-4 sm:px-5 sm:pt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6 lg:px-6 xl:grid-cols-[minmax(0,1fr)_390px]">
          <section
            aria-label="Game board"
            className="mx-auto flex w-full max-w-[600px] min-w-[min(100%,300px)] flex-col gap-2 lg:max-w-[min(600px,calc(100dvh-252px))]"
          >
            {/* Compact contextual status strip */}
            {gameType === "pvp" ? (
              <div className="space-y-1.5">
                <div
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium",
                    isMyTurn
                      ? "border-primary/40 bg-emerald-950/35 text-emerald-300"
                      : "border-line bg-surface-panel text-muted-foreground",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 w-2 rounded-full",
                        isMyTurn ? "bg-emerald-400" : "bg-muted-foreground/60",
                      )}
                    />
                    <span>{pvpStatusText}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/85">{roleBadge}</span>
                    <span className="tabular-nums">
                      {spectatorCount === 1 ? "1 spectator" : `${spectatorCount} spectators`}
                    </span>
                  </div>
                </div>

                {connection !== "online" && (
                  <p
                    role="status"
                    className="flex items-center gap-2 rounded-md border border-amber-500/35 bg-amber-950/35 px-3 py-1.5 text-xs font-medium text-amber-200"
                  >
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    Reconnecting…
                  </p>
                )}

                {phase === "active" && !opponentConnected && (
                  <p
                    role="status"
                    className="flex items-center gap-2 rounded-md border border-red-500/35 bg-red-950/35 px-3 py-1.5 text-xs font-medium text-red-200"
                  >
                    <WifiOff className="h-3.5 w-3.5 shrink-0" />
                    {assignedColor === "spectator" ? "Player" : "Opponent"} disconnected. Clocks keep running.
                  </p>
                )}

                {roomError && (
                  <p
                    role="alert"
                    className="flex items-center gap-2 rounded-md border border-red-500/45 bg-red-950/45 px-3 py-1.5 text-xs font-medium text-red-200"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {roomError}
                  </p>
                )}
              </div>
            ) : (
              <div
                role="status"
                aria-live="polite"
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-xl border p-1 text-xs font-medium transition-colors",
                  engineError
                    ? "border-red-500/45 bg-red-950/45 text-red-200"
                    : usingFallback
                      ? "border-amber-500/35 bg-amber-950/30 text-amber-200"
                      : botThinking
                        ? "border-primary/30 bg-emerald-950/25 text-emerald-200"
                        : "border-line bg-surface-panel text-muted-foreground",
                )}
              >
                {result && history.length > 0 ? (
                  <button
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 font-semibold text-emerald-300 hover:bg-emerald-500/25"
                    onClick={() => setReviewing(true)}
                  >
                    <ChartNoAxesColumn className="h-4 w-4" />
                    Open review
                  </button>
                ) : !engineError && (
                  <select
                    aria-label="Ami difficulty"
                    value={difficulty}
                    onChange={event => chooseDifficulty(event.target.value)}
                    className="h-10 cursor-pointer rounded-lg border border-line-strong bg-surface-elevated px-2 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option>Easy</option>
                    <option>Balanced</option>
                    <option>Challenge</option>
                  </select>
                )}
                {!result && !engineError && !usingFallback && (
                  <button
                    aria-pressed={coach}
                    onClick={() => setCoach(!coach)}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface-elevated px-2.5 font-semibold text-foreground hover:bg-surface-hover aria-pressed:border-emerald-500/50 aria-pressed:bg-emerald-500/15 aria-pressed:text-emerald-300"
                  >
                    <GraduationCap className="h-4 w-4" />
                    Coach
                  </button>
                )}
                {engineError ? (
                  <>
                    <span className="flex flex-1 items-center gap-1.5 pl-1">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Ami is unavailable. Clock paused.
                    </span>
                    <button
                      type="button"
                      onClick={retryEngine}
                      className="h-10 rounded-lg border border-red-400/50 bg-red-900/50 px-3 text-xs font-semibold text-white transition-colors hover:bg-red-800/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Retry
                    </button>
                  </>
                ) : usingFallback ? (
                  <span className="ml-auto flex items-center gap-1.5 pr-1.5">
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    Ami is switching to the backup engine…
                  </span>
                ) : botThinking ? (
                  <span className="ml-auto flex items-center gap-1.5 pr-1.5">
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    Ami is thinking…
                  </span>
                ) : (
                  <span className="ml-auto flex items-center gap-1.5 pr-1.5 text-right">
                    {!result && (
                      <span aria-hidden="true" className={cn("h-2 w-2 shrink-0 rounded-full", inCheck ? "bg-red-400" : "bg-emerald-400")} />
                    )}
                    {result || inCheck ? status : "Your turn"}
                  </span>
                )}
              </div>
            )}

            <PlayerBar side={topSide} />
            {gameType === "ai" && coach && !result && game.turn() === "w"
              ? <CoachBoard key={game.fen()} /> : <Chessboard />}
            <PlayerBar side={bottomSide} />
          </section>

          <aside
            aria-label="Game panel"
            className="mx-auto w-full max-w-[600px] lg:sticky lg:top-[68px] lg:h-[min(calc(100dvh-96px),680px)] lg:max-w-none"
          >
            <RightPanel />
          </aside>
        </main>

        <Footer />
        <GameSoundEffects />
        <GameStatusPopup onHome={onHome} />
        <PromotionDialog
          isOpen={!!pendingPromotion}
          color={game.turn()}
          onPromote={handlePromotion}
          onCancel={cancelPromotion}
        />
      </div>
    </DndProvider>
  )
}

export default function ChessGame({ mode = "ai", gameId, onHome }: ChessGameProps) {
  return (
    <MotionConfig reducedMotion="user">
      <GameProvider mode={mode} gameId={gameId}>
        <ChessGameContent onHome={onHome} />
      </GameProvider>
    </MotionConfig>
  )
}
