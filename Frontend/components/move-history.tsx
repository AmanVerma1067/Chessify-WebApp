"use client"

import { useEffect, useRef } from "react"
import { useGame } from "@/components/game-context"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

export default function MoveHistory() {
  const { history, currentMove } = useGame()
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const groupedMoves = []
  for (let i = 0; i < history.length; i += 2) {
    groupedMoves.push({
      number: Math.floor(i / 2) + 1,
      white: history[i],
      whiteIndex: i,
      black: history[i + 1],
      blackIndex: i + 1,
    })
  }

  useEffect(() => {
    const viewport = scrollAreaRef.current?.querySelector(
      "[data-radix-scroll-area-viewport]",
    ) as HTMLDivElement | null
    if (viewport) viewport.scrollTop = viewport.scrollHeight
  }, [history.length])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Move History
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
          {currentMove} {currentMove === 1 ? "ply" : "plies"}
        </span>
      </div>

      <ScrollArea
        ref={scrollAreaRef}
        className="h-[240px] min-h-0 flex-1 rounded-lg border border-line bg-background/70 lg:h-auto"
      >
        {groupedMoves.length === 0 ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center px-4 text-center">
            <p className="text-sm font-medium text-muted-foreground">No moves yet</p>
            <p className="mt-1 text-xs text-muted-foreground/75">
              Tap or drag a piece to begin.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line/60 p-1.5">
            {groupedMoves.map((move) => {
              const isWhiteCurrent = move.whiteIndex === currentMove - 1
              const isBlackCurrent = Boolean(move.black) && move.blackIndex === currentMove - 1

              return (
                <div
                  key={move.number}
                  className="grid grid-cols-[2.25rem_1fr_1fr] items-center gap-1 py-1 text-sm"
                >
                  <span className="pl-2 font-mono text-xs text-muted-foreground tabular-nums">
                    {move.number}.
                  </span>

                  <span
                    data-current-move={isWhiteCurrent ? "true" : undefined}
                    aria-current={isWhiteCurrent ? "step" : undefined}
                    className={cn(
                      "rounded-md px-2 py-1 font-mono text-[13px] font-medium tabular-nums",
                      isWhiteCurrent
                        ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/35"
                        : "text-foreground/90",
                    )}
                  >
                    {move.white?.san}
                  </span>

                  <span
                    data-current-move={isBlackCurrent ? "true" : undefined}
                    aria-current={isBlackCurrent ? "step" : undefined}
                    className={cn(
                      "rounded-md px-2 py-1 font-mono text-[13px] font-medium tabular-nums",
                      isBlackCurrent
                        ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/35"
                        : "text-foreground/90",
                    )}
                  >
                    {move.black?.san ?? ""}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}
