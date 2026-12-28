"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { useGame } from "@/components/game-context"
import { ChessIcon } from "@/components/chess-icon"
import { BoardThemeSelector } from "@/components/board-theme"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function Navbar({ onHome }: { onHome?: () => void }) {
  const router = useRouter()
  const { gameMode, setGameMode, gameType, roomId } = useGame()

  const goHome = () => {
    if (onHome) onHome()
    else router.push("/")
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-5 lg:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={goHome}
            aria-label="Home"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-line hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={goHome}
            className="flex min-w-0 items-center gap-2 rounded-md py-1 pr-1 text-left transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChessIcon className="h-6 w-6 shrink-0 text-primary" />
            <span className="truncate text-lg font-bold tracking-tight text-foreground">
              Chessify
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {gameType === "ai" ? (
            <Select
              value={gameMode}
              onValueChange={(value) => setGameMode(value as "blitz" | "rapid" | "unlimited")}
            >
              <SelectTrigger
                aria-label="Time control"
                className="h-9 w-[118px] border-line bg-surface-elevated px-2.5 text-xs font-medium text-foreground hover:bg-surface-hover focus:ring-ring sm:w-[132px]"
              >
                <SelectValue placeholder="Time control" />
              </SelectTrigger>
              <SelectContent
                align="end"
                className="border-line-strong bg-popover text-popover-foreground shadow-xl"
              >
                <SelectItem value="blitz" className="cursor-pointer py-2 text-xs font-medium focus:bg-surface-hover focus:text-foreground">
                  Blitz 5+0
                </SelectItem>
                <SelectItem value="rapid" className="cursor-pointer py-2 text-xs font-medium focus:bg-surface-hover focus:text-foreground">
                  Rapid 10+0
                </SelectItem>
                <SelectItem value="unlimited" className="cursor-pointer py-2 text-xs font-medium focus:bg-surface-hover focus:text-foreground">
                  Unlimited
                </SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface-elevated px-2.5 text-xs font-medium text-muted-foreground">
              <span className="hidden sm:inline">Room</span>
              <span className="font-mono font-semibold tracking-wider text-foreground tabular-nums">
                {roomId}
              </span>
            </span>
          )}

          <BoardThemeSelector compact />

          <button
            type="button"
            onClick={goHome}
            className="hidden h-9 items-center gap-1.5 rounded-md border border-line bg-transparent px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </button>
        </div>
      </div>
    </header>
  )
}
