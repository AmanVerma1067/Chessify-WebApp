"use client"

import { useEffect, useState } from "react"
import { remaining, type Match } from "@/lib/chess/game"

// Display only the next changed second. Timers can be throttled in a hidden
// tab, so the authoritative time always comes from the timestamped match.
export function useGameClock(match: Match, onLocalExpiry?: (now: number) => void) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (match.startedAt === null) return
    let timer: ReturnType<typeof setTimeout>
    function tick() {
      clearTimeout(timer)
      const timestamp = Date.now()
      const left = remaining(match, timestamp)[match.game.turn()]
      setNow(timestamp)
      if (left === 0) onLocalExpiry?.(timestamp)
      else timer = setTimeout(tick, Math.ceil(left % 1000 || 1000))
    }
    timer = setTimeout(tick, 0)
    document.addEventListener("visibilitychange", tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [match, onLocalExpiry])
  const times = remaining(match, now)
  return { timeWhite: Math.ceil(times.w / 1000), timeBlack: Math.ceil(times.b / 1000) }
}
