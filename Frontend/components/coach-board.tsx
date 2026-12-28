"use client"

import { useEffect, useState } from "react"
import type { Move } from "chess.js"
import { StockfishWorker } from "@/lib/engine/worker"
import { reviewMove, suggestion } from "@/lib/engine/analysis"
import { explain, hint } from "@/lib/engine/coach"
import { useGame } from "./game-context"
import Chessboard from "./chessboard"
import { AmiAvatar } from "./player-avatars"

export default function CoachBoard() {
  const { history } = useGame()
  const [level, setLevel] = useState(0)
  const [best, setBest] = useState<Move>()
  const [feedback, setFeedback] = useState<string>()
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function coach() {
      let engine: StockfishWorker | undefined
      try {
        engine = new StockfishWorker(true)
        const move = await suggestion(engine, history, signal)
        signal.throwIfAborted()
        setBest(move)
        setUnavailable(!move)
        const index = history.length - 2
        if (index >= 0) {
          const report = await reviewMove(engine, history, index, signal)
          if (!signal.aborted) setFeedback(explain(history[index], report))
        }
      } catch {
        if (!signal.aborted) setUnavailable(true)
      } finally {
        engine?.close()
      }
    }
    void coach()
    return () => controller.abort()
  }, [history])

  return (
    <>
      <Chessboard arrow={level === 3 ? best?.lan : undefined} />
      <div className="flex items-center gap-2 rounded-xl border border-emerald-800 bg-emerald-950/40 p-2 text-xs text-emerald-100">
        <AmiAvatar />
        <p className="flex-1" aria-live="polite">
          {best && level
            ? hint(best, level)
            : (feedback ??
              (best ? "Want a hint?" : unavailable ? "Hint unavailable" : "Checking the position…"))}
        </p>
        {best && (
          <button
            className="min-h-10 rounded-lg bg-emerald-800 px-3 font-semibold"
            onClick={() => setLevel((level + 1) % 4)}
          >
            {level === 3 ? "Hide" : "Hint " + (level + 1) + "/3"}
          </button>
        )}
      </div>
    </>
  )
}
