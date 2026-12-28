"use client"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"
import { TouchBackend } from "react-dnd-touch-backend"
import { useMediaQuery } from "@/hooks/use-media-query"
import RoomStatus from "./room-status"
import { formatTime } from "@/lib/utils"
import Navbar from "@/components/navbar"
import Chessboard from "@/components/chessboard"
import RightPanel from "@/components/right-panel"
import Footer from "@/components/footer"
import MaterialDisplay from "@/components/material-display"
import { GameProvider, useGame } from "@/components/game-context"
import GameStatusPopup from "@/components/game-status-popup"
import PromotionDialog from "@/components/promotion-dialog"

interface ChessGameProps {
  mode?: "ai" | "pvp"
  gameId?: string
  onHome?: () => void
}

function ChessGameContent({ onHome }: ChessGameProps) {
  const isMobile = useMediaQuery("(max-width: 768px)")
  const backend = isMobile ? TouchBackend : HTML5Backend

  const {
    engineError, retryEngine, usingFallback, botThinking,
    pendingPromotion,

    handlePromotion,
    cancelPromotion,
    game,
    gameType,
    assignedColor, phase, connection, roomError, timeWhite, timeBlack, spectatorCount, status, pendingAction,
  } = useGame()

  if (gameType === "pvp" && (phase === "waiting" || connection === "failed")) return <RoomStatus />

  const currentTurn = game.turn() // 'w' or 'b'
  const isMyTurn = gameType === "pvp" && assignedColor === currentTurn
  const turnLabel = currentTurn === "w" ? "White" : "Black"

  return (
    <DndProvider backend={backend}>
      <div className="flex flex-col min-h-screen bg-slate-950">
        <Navbar onHome={onHome} />
        <div className="flex flex-col md:flex-row flex-1 gap-4 p-4 max-w-7xl mx-auto w-full">
          <div className="w-full md:w-3/5 space-y-4">
            <MaterialDisplay />

            {/* PvP turn indicator */}
            {gameType === "pvp" && (
              <div className={`flex items-center justify-between px-4 py-2.5 rounded-lg border transition-colors duration-300 ${isMyTurn
                  ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-300"
                  : "bg-slate-800/60 border-slate-700 text-slate-400"
                }`}>
                <div className="flex items-center gap-2">
                  <span className={`inline-block w-2 h-2 rounded-full ${isMyTurn ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                  <span className="text-sm font-medium">
                    {phase === "finished" ? status : pendingAction ? "Confirming…" : assignedColor === "spectator"
                      ? `${turnLabel}'s turn`
                      : isMyTurn
                        ? "Your Turn"
                        : "Opponent's Turn"}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  {assignedColor === "w" ? "You: White" : assignedColor === "b" ? "You: Black" : "Spectating"}
                </span>
              </div>
            )}

            {gameType === "pvp" && <div className="text-sm text-slate-200" role="status">
              White {formatTime(timeWhite)} · Black {formatTime(timeBlack)} · Spectators {spectatorCount}
              {connection !== "online" && <p>Reconnecting…</p>}
              {roomError && <p role="alert">{roomError}</p>}
            </div>}
            {gameType === "ai" && <div role="status" className="text-sm text-slate-300">
              {engineError ? <>AI unavailable. Clock paused. <button className="underline" onClick={retryEngine}>Retry</button></> :
                usingFallback ? "Trying the backup engine…" : botThinking ? "AI is thinking…" : null}
            </div>}
            <Chessboard />
          </div>
          <div className="w-full md:w-2/5 mt-4 md:mt-0">
            <RightPanel />
          </div>
        </div>
        <Footer />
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
    <GameProvider mode={mode} gameId={gameId}>
      <ChessGameContent onHome={onHome} />
    </GameProvider>
  )
}