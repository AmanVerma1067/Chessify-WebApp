"use client"

import { useCallback, useEffect, useState } from "react"
import { expire, newMatch, parseUci, play, remaining, resign, undoTurn, type GameMode, type Match, type MoveInput } from "@/lib/chess/game"

async function requestMove(match: Match, signal: AbortSignal) {
  const response = await fetch("/api/chess", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fen: match.game.fen(), depth: 3 }), signal
  })
  if (!response.ok) throw Error("Move unavailable")
  return parseUci((await response.json()).move)
}

export function useAiMatch(enabled: boolean) {
  const [match, setMatch] = useState(() => newMatch("rapid", Date.now()))
  const [failed, setFailed] = useState<Match | null>(null)
  const error = failed === match
  const thinking = enabled && !match.result && match.game.turn() === "b" && !error

  useEffect(() => {
    if (!thinking) return
    const controller = new AbortController()
    const timeout = AbortSignal.timeout(9000)
    requestMove(match, AbortSignal.any([controller.signal, timeout])).then(input => {
      if (controller.signal.aborted) return
      const next = play(match, input, "b", Date.now())
      if (next === match) throw Error("Illegal response")
      setMatch(current => current === match ? next : current)
    }).catch(() => {
      if (controller.signal.aborted) return
      const now = Date.now()
      const paused = { ...expire(match, now), times: remaining(match, now), startedAt: null }
      setFailed(paused)
      setMatch(current => current === match ? paused : current)
    })
    return () => controller.abort()
  }, [match, thinking])

  function restart(mode: GameMode = match.mode) {
    setFailed(null)
    setMatch(newMatch(mode, Date.now()))
  }
  function commit(action: (current: Match, now: number) => Match) {
    const now = Date.now()
    setMatch(current => current === match ? action(current, now) : current)
  }
  return {
    match, thinking, error, restart,
    retry: () => {
      if (error) commit((m, now) => ({ ...m, startedAt: m.mode === "unlimited" ? null : now }))
    },
    move: (input: MoveInput) => commit((m, now) => play(m, input, "w", now)),
    undo: () => commit(undoTurn),
    resign: () => commit((m, now) => resign(m, "w", now)),
    expireAt: useCallback((now: number) => setMatch(current => expire(current, now)), []),
  }
}
