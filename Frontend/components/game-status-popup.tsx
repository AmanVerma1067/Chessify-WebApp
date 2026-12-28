"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Clock, Handshake, Home, RefreshCw, Trophy, X } from "lucide-react"
import { useGame } from "@/components/game-context"
import { cn } from "@/lib/utils"

export default function GameStatusPopup({ onHome }: { onHome?: () => void }) {
  const { result, status, resetGame, gameType, history, setReviewing } = useGame()
  const [dismissed, setDismissed] = useState<typeof result>(null)
  const router = useRouter()

  const isVisible = Boolean(result && result !== dismissed)

  useEffect(() => {
    if (!isVisible) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(result)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isVisible, result])

  const Icon =
    result?.reason === "timeout"
      ? Clock
      : result?.winner
        ? Trophy
        : Handshake

  const handlePrimaryAction = () => {
    if (gameType === "pvp") router.push("/?lobby=1")
    else resetGame()
  }

  return (
    <AnimatePresence>
      {isVisible && result && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          role="dialog"
          aria-modal="false"
          aria-labelledby="game-result-title"
          aria-describedby="game-result-status"
          className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 sm:bottom-6"
        >
          <div
            className={cn(
              "rounded-2xl border bg-surface-panel/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-5",
              result.winner
                ? "border-primary/45"
                : result.reason === "abandoned"
                  ? "border-red-500/40"
                  : "border-line-strong",
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                  result.winner
                    ? "border-primary/35 bg-emerald-950/50 text-emerald-300"
                    : result.reason === "abandoned"
                      ? "border-red-500/35 bg-red-950/40 text-red-300"
                      : "border-line-strong bg-surface-elevated text-foreground",
                )}
              >
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <h2
                  id="game-result-title"
                  className="text-base font-bold tracking-tight text-foreground"
                >
                  Game Over
                </h2>
                <p
                  id="game-result-status"
                  className="mt-0.5 text-sm text-muted-foreground"
                >
                  {status}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDismissed(result)}
                aria-label="Dismiss game result"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {gameType === "ai" && history.length > 0 && (
              <button className="mt-4 h-11 w-full rounded-lg bg-emerald-950 font-semibold text-emerald-200"
                onClick={() => { setDismissed(result); setReviewing(true) }}>Review Game</button>
            )}
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {gameType === "pvp" ? (
                  <>
                    <Home className="h-4 w-4" />
                    New Room
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    Play Again
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => (onHome ? onHome() : router.push("/"))}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface-elevated px-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Home className="h-4 w-4" />
                Home
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
