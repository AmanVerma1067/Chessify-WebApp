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

import { StockfishWorker } from "@/lib/engine/worker"
import { requestMove } from "@/lib/engine/request"

export function useAiMatch(enabled: boolean) {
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
    requestMove(match, engine.current, controller.signal, () => {
      if (!controller.signal.aborted) setFallback(match)
    })
      .then((input) => {
        if (controller.signal.aborted) return
        const next = play(match, input, "b", Date.now())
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
    return () => controller.abort()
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
