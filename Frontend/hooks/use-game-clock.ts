"use client"

import { useEffect, useState } from "react"
import { remaining, type Match } from "@/lib/chess/game"

export function useGameClock(match: Match, expireAt: (now: number) => void) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (match.startedAt === null) return
    function tick() {
      const timestamp = Date.now()
      setNow(timestamp)
      if (remaining(match, timestamp)[match.game.turn()] === 0) expireAt(timestamp)
    }
    const interval = setInterval(tick, 250)
    document.addEventListener("visibilitychange", tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [match, expireAt])
  const times = remaining(match, now)
  return { timeWhite: Math.ceil(times.w / 1000), timeBlack: Math.ceil(times.b / 1000) }
}
