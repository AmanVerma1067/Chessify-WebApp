"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Flag, RefreshCw, RotateCcw, Undo2 } from "lucide-react"
import { useGame } from "@/components/game-context"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function GameControls() {
  const router = useRouter()
  const {
    undoMove,
    resetGame,
    resignGame,
    flipBoard,
    canUndo,
    canResign,
    assignedColor,
    status,
    game,
    gameType,
    roomId,
  } = useGame()

  const [resignDialogOpen, setResignDialogOpen] = useState(false)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)

  const roleLabel =
    assignedColor === "spectator"
      ? "Spectator"
      : assignedColor === "w"
        ? "White"
        : "Black"

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
        {gameType === "ai" && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => undoMove()}
              disabled={!canUndo}
              className="h-11 justify-start gap-2.5 border-line bg-surface-elevated text-sm font-medium text-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <Undo2 className="h-4 w-4 text-muted-foreground" />
              Undo Last Move
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => flipBoard()}
              className="h-11 justify-start gap-2.5 border-line bg-surface-elevated text-sm font-medium text-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4 text-muted-foreground" />
              Flip Board
            </Button>
          </>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={() => setResetDialogOpen(true)}
          className="h-11 justify-start gap-2.5 border-line bg-surface-elevated text-sm font-medium text-foreground hover:bg-surface-hover hover:text-foreground"
        >
          <RefreshCw className="h-4 w-4 text-muted-foreground" />
          New Game
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => setResignDialogOpen(true)}
          disabled={!canResign}
          className="h-11 justify-start gap-2.5 border-red-500/30 bg-red-950/20 text-sm font-medium text-red-300 hover:bg-red-950/45 hover:text-red-200 disabled:border-line disabled:bg-surface-elevated/50 disabled:text-muted-foreground"
        >
          <Flag className="h-4 w-4" />
          Resign Game
        </Button>
      </div>

      <div className="mt-auto rounded-lg border border-line bg-background/70 p-3.5">
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Match Summary
        </h3>
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Status</dt>
            <dd className="text-right font-medium text-foreground">{status}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Playing as</dt>
            <dd className="font-medium text-foreground">{roleLabel}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Turn</dt>
            <dd className="font-medium text-foreground">
              {game.turn() === "w" ? "White" : "Black"}
            </dd>
          </div>
          {gameType === "pvp" && roomId && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Room</dt>
              <dd className="font-mono font-semibold tracking-wider text-foreground tabular-nums">
                {roomId}
              </dd>
            </div>
          )}
        </dl>
      </div>

      <AlertDialog open={resignDialogOpen} onOpenChange={setResignDialogOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-xl border-line-strong bg-surface-panel text-foreground shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-semibold text-foreground">
              Resign this game?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground">
              This action cannot be undone. The game will end immediately and count as a loss.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-line bg-surface-elevated text-foreground hover:bg-surface-hover hover:text-foreground">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                resignGame()
                setResignDialogOpen(false)
              }}
              className="bg-red-600 text-white hover:bg-red-500"
            >
              Resign
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-xl border-line-strong bg-surface-panel text-foreground shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-semibold text-foreground">
              {gameType === "pvp" ? "Return to lobby?" : "Start a new game?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground">
              {gameType === "pvp"
                ? "Leave this room and return to the lobby? The clock will keep running while you are away."
                : "The current game will be cleared and a fresh game will start."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-line bg-surface-elevated text-foreground hover:bg-surface-hover hover:text-foreground">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (gameType === "pvp") router.push("/?lobby=1")
                else resetGame()
                setResetDialogOpen(false)
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              New Game
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
