"use client"

import Link from "next/link"
import { useState } from "react"
import { useGame } from "./game-context"
import { ChessIcon } from "./chess-icon"

export default function RoomStatus() {
  const { connection, roomError, assignedColor, roomId } = useGame()
  const [feedback, setFeedback] = useState("")
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + "/game/" + roomId)
      setFeedback("Copied!")
    } catch {
      setFeedback("Copy failed. Share the room code instead.")
    }
  }
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 text-slate-100 px-4">
      <ChessIcon className="h-12 w-12 text-violet-400" />
      <h2 role="status">
        {connection === "online"
          ? "Waiting for opponent..."
          : connection === "failed"
            ? roomError
            : connection === "reconnecting"
              ? "Reconnecting to room…"
              : "Connecting to room…"}
      </h2>
      {connection === "online" && (
        <>
          <p>You are {assignedColor === "w" ? "White" : assignedColor === "b" ? "Black" : "a spectator"}</p>
          <span className="text-3xl font-mono text-cyan-400 tracking-widest">{roomId}</span>
          <button className="px-5 py-3 bg-violet-600 rounded-lg" onClick={copy}>
            Copy Link
          </button>
          <p aria-live="polite">{feedback}</p>
        </>
      )}
      {connection === "failed" && <button onClick={() => window.location.reload()}>Retry</button>}
      <Link href="/?lobby=1">Back to lobby</Link>
    </div>
  )
}
