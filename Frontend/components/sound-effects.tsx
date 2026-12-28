"use client"

import { useEffect, useRef } from "react"
import { Volume2, VolumeX } from "lucide-react"
import { useGame } from "@/components/game-context"
import {
  isSoundMuted,
  playChessSound,
  toggleSoundMuted,
  unlockAudio,
  useSoundMuted,
} from "@/lib/sound"

export function SoundToggleButton() {
  const muted = useSoundMuted()
  return (
    <button
      type="button"
      onClick={() => {
        if (muted) unlockAudio()
        toggleSoundMuted()
      }}
      aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
      aria-pressed={muted}
      title={muted ? "Sound off" : "Sound on"}
      className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface-elevated text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-9"
    >
      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
    </button>
  )
}

export function GameSoundEffects() {
  const { gameType, roomId, connection, history, lastMove, inCheck, result, assignedColor } =
    useGame()
  const prevRef = useRef<{
    seeded: boolean
    scope: string
    ply: number
    lan: string | null
    resultKey: string | null
  }>({
    seeded: false,
    scope: "",
    ply: 0,
    lan: null,
    resultKey: null,
  })

  useEffect(() => {
    const onGesture = () => {
      if (!isSoundMuted()) unlockAudio()
    }
    // Touch browsers may grant audio activation only on release.
    window.addEventListener("pointerup", onGesture, { passive: true })
    window.addEventListener("pointerdown", onGesture, { passive: true })
    window.addEventListener("keydown", onGesture, { passive: true })
    return () => {
      window.removeEventListener("pointerup", onGesture)
      window.removeEventListener("pointerdown", onGesture)
      window.removeEventListener("keydown", onGesture)
    }
  }, [])

  useEffect(() => {
    const scope = gameType === "pvp" ? `pvp:${roomId ?? ""}` : "ai"
    const ply = history.length
    const lan = lastMove?.lan ?? null
    const resultKey = result ? `${result.reason}:${result.winner ?? "draw"}` : null

    // Never play historical sounds while connecting/reconnecting in multiplayer.
    if (gameType === "pvp" && connection !== "online") {
      prevRef.current = { seeded: false, scope, ply, lan, resultKey }
      return
    }

    const prev = prevRef.current
    if (!prev.seeded || prev.scope !== scope) {
      prevRef.current = { seeded: true, scope, ply, lan, resultKey }
      return
    }

    // Undo or reset updates baseline silently.
    if (ply < prev.ply || (ply === 0 && prev.ply > 0)) {
      prevRef.current = { seeded: true, scope, ply, lan, resultKey }
      return
    }

    // Bulk state catch-up (e.g. re-sync after missing several plies) stays silent.
    if (ply > prev.ply + 1) {
      prevRef.current = { seeded: true, scope, ply, lan, resultKey }
      return
    }

    const isNewMove = ply === prev.ply + 1 && lan !== null && lan !== prev.lan
    const isNewResult = resultKey !== null && resultKey !== prev.resultKey

    prevRef.current = { seeded: true, scope, ply, lan, resultKey }

    if (isNewResult && result) {
      if (!result.winner) {
        playChessSound("draw")
      } else if (assignedColor === "spectator" || result.winner === assignedColor) {
        playChessSound("victory")
      } else {
        playChessSound("defeat")
      }
    } else if (isNewMove && lastMove) {
      if (inCheck) {
        playChessSound("check")
      } else if (lastMove.isKingsideCastle() || lastMove.isQueensideCastle()) {
        playChessSound("castle")
      } else if (lastMove.isCapture() || lastMove.isEnPassant()) {
        playChessSound("capture")
      } else {
        playChessSound("move")
      }
    }
  }, [gameType, roomId, connection, history.length, lastMove, inCheck, result, assignedColor])

  return null
}
