"use client"

import { useCallback, useRef, useEffect, useState } from "react"
import {
  expire,
  newMatch,
  play,
  remaining,
  resign,
  undoTurn,
  type GameMode,
  type Match,
  type MoveInput,
} from "@/lib/chess/game"

import { StockfishWorker, isDifficulty, type Difficulty } from "@/lib/engine/worker"
import { requestMove } from "@/lib/engine/request"
import { computeAiTargetDelayMs, remainingWaitMs } from "@/lib/engine/pacing"

export function useAiMatch(enabled: boolean) {
  const [difficulty, setDifficulty] = useState<Difficulty>(() => {
    try {
      const saved = enabled && localStorage.getItem("ami-difficulty")
      if (isDifficulty(saved)) return saved
    } catch { /* Storage can be blocked. */ }
    return "Balanced"
  })
  // A search owns its preset through fallback and presentation delay.
  const nextDifficulty = useRef(difficulty)
  function chooseDifficulty(value: string) {
    if (!enabled || !isDifficulty(value)) return
    nextDifficulty.current = value
    setDifficulty(value)
    try { localStorage.setItem("ami-difficulty", value) } catch { /* Session only. */ }
  }
  const [match, setMatch] = useState(() => newMatch("rapid", Date.now()))
  const [failed, setFailed] = useState<Match | null>(null)
  const engine = useRef<StockfishWorker | null>(null)
  const [fallback, setFallback] = useState<Match | null>(null)
  const [generation, setGeneration] = useState(0)
  useEffect(() => {
    if (!enabled) return
    try {
      engine.current = new StockfishWorker()
    } catch {
      engine.current = null
    }
    return () => {
      engine.current?.close()
      engine.current = null
    }
  }, [enabled, generation])

  const error = failed === match
  const thinking = enabled && !match.result && match.game.turn() === "b" && !error

  useEffect(() => {
    if (!thinking) return
    const controller = new AbortController()
    const requestedAt = Date.now()
    let delayTimer: number | undefined

    requestMove(match, engine.current, controller.signal, nextDifficulty.current, () => {
      if (!controller.signal.aborted) setFallback(match)
    })
      .then(async (input) => {
        if (controller.signal.aborted) return
        const preview = play(match, input, "b", Date.now())
        if (preview === match) throw Error("Illegal response")
        setFallback(null)

        const last = preview.history.at(-1)
        const now = Date.now()
        const botRemaining = remaining(match, now).b
        const pieceCount = preview.game
          .board()
          .reduce((count, row) => count + row.filter(Boolean).length, 0)

        const targetDelay = last
          ? computeAiTargetDelayMs({
              ply: preview.history.length,
              remainingMs: botRemaining,
              move: last,
              givesCheck: preview.game.inCheck(),
              isUnlimited: match.mode === "unlimited",
              pieceCount,
            })
          : 0

        const waitMs = remainingWaitMs(targetDelay, now - requestedAt)
        if (waitMs > 0) {
          await new Promise<void>((resolve) => {
            const onAbort = () => {
              if (delayTimer !== undefined) window.clearTimeout(delayTimer)
              resolve()
            }
            delayTimer = window.setTimeout(() => {
              controller.signal.removeEventListener("abort", onAbort)
              resolve()
            }, waitMs)
            controller.signal.addEventListener("abort", onAbort, { once: true })
          })
        }

        if (controller.signal.aborted) return
        const committedAt = Date.now()
        const next = play(match, input, "b", committedAt)
        if (next === match) throw Error("Illegal response")
        setMatch((current) => (current === match ? next : current))
      })
      .catch(() => {
        if (controller.signal.aborted) return
        const now = Date.now()
        const paused = { ...expire(match, now), times: remaining(match, now), startedAt: null }
        setFailed(paused)
        setMatch((current) => (current === match ? paused : current))
      })
    return () => {
      if (delayTimer !== undefined) window.clearTimeout(delayTimer)
      controller.abort()
    }
  }, [match, thinking])

  function restart(mode: GameMode = match.mode) {
    setGeneration((n) => n + 1)
    setFailed(null)
    setMatch(newMatch(mode, Date.now()))
  }
  function commit(action: (current: Match, now: number) => Match) {
    const now = Date.now()
    setMatch((current) => (current === match ? action(current, now) : current))
  }
  return {
    match,
    difficulty,
    chooseDifficulty,
    thinking,
    error,
    restart,
    usingFallback: thinking && match === fallback,
    retry: () => {
      if (!error) return
      setGeneration((n) => n + 1)
      commit((m, now) => ({ ...m, startedAt: m.mode === "unlimited" ? null : now }))
    },
    move: (input: MoveInput) => commit((m, now) => play(m, input, "w", now)),
    undo: () => {
      if (thinking || error) setGeneration((n) => n + 1)
      commit(undoTurn)
    },
    resign: () => commit((m, now) => resign(m, "w", now)),
    expireAt: useCallback((now: number) => setMatch((current) => expire(current, now)), []),
  }
}
