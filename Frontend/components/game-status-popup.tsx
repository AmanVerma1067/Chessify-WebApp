"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { ChartNoAxesColumn, Clock, Handshake, Home, RefreshCw, Trophy, Users, X } from "lucide-react"
import { useGame } from "@/components/game-context"
import { cn } from "@/lib/utils"

export default function GameStatusPopup({ onHome }: { onHome?: () => void }) {
  const { result, status, resetGame, gameType, history, setReviewing } = useGame()
  const [dismissed, setDismissed] = useState<typeof result>(null)
  const router = useRouter()
  const isVisible = Boolean(result && result !== dismissed)
  const canReview = gameType === "ai" && history.length > 0

  useEffect(() => {
    if (!isVisible) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(result)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isVisible, result])

  const Icon = result?.reason === "timeout" ? Clock : result?.winner ? Trophy : Handshake
  const primaryAction = "bg-primary text-primary-foreground hover:bg-primary/90"
  const secondaryAction = "border border-line-strong bg-surface-elevated text-foreground hover:bg-surface-hover"
  const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

  return (
    <AnimatePresence>
      {isVisible && result && (
        // Auto margins handle centering independently of Motion's vertical transform.
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          role="dialog"
          aria-modal="false"
          aria-labelledby="game-result-title"
          aria-describedby="game-result-status"
          className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto max-h-[calc(100dvh-2rem-env(safe-area-inset-bottom)-env(safe-area-inset-top))] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-emerald-400/30 bg-surface-panel p-3.5 shadow-[0_12px_48px_rgba(0,0,0,0.65)] sm:p-5"
        >
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1" aria-live="polite">
              <h2 id="game-result-title" className="text-lg font-bold leading-tight tracking-tight">
                Game Over
              </h2>
              <p id="game-result-status" className="mt-0.5 text-sm text-muted-foreground">
                {status}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(result)}
              aria-label="Dismiss game result"
              className="-mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {canReview && (
              <button
                type="button"
                className={cn(action, primaryAction, "col-span-2")}
                onClick={() => {
                  setDismissed(result)
                  setReviewing(true)
                }}
              >
                <ChartNoAxesColumn className="h-4 w-4" />
                Review Game
              </button>
            )}
            <button
              type="button"
              onClick={() => gameType === "pvp" ? router.push("/?lobby=1") : resetGame()}
              className={cn(action, canReview ? secondaryAction : primaryAction)}
            >
              {gameType === "pvp" ? (
                <><Users className="h-4 w-4" /> New Room</>
              ) : (
                <><RefreshCw className="h-4 w-4" /> Play Again</>
              )}
            </button>
            <button
              type="button"
              onClick={() => (onHome ? onHome() : router.push("/"))}
              className={cn(action, secondaryAction)}
            >
              <Home className="h-4 w-4" />
              Home
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
