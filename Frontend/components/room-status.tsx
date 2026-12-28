"use client"

import Link from "next/link"
import { useState } from "react"
import { AlertTriangle, ArrowLeft, Check, Copy, Loader2, RefreshCw } from "lucide-react"
import { useGame } from "@/components/game-context"
import { ChessIcon } from "@/components/chess-icon"
import { Button } from "@/components/ui/button"

export default function RoomStatus() {
  const { connection, roomError, assignedColor, roomId } = useGame()
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState("")

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/game/${roomId}`)
      setCopied(true)
      setFeedback("Invite link copied to clipboard.")
    } catch {
      setCopied(false)
      setFeedback("Copy failed. Share the room code instead.")
    }
  }

  const headingText =
    connection === "online"
      ? "Waiting for opponent..."
      : connection === "failed"
        ? roomError || "Unable to connect to room."
        : connection === "reconnecting"
          ? "Reconnecting to room…"
          : "Connecting to room…"

  const roleText =
    assignedColor === "w"
      ? "White"
      : assignedColor === "b"
        ? "Black"
        : "a spectator"

  return (
    <main className="navy-chess-backdrop flex min-h-dvh flex-col items-center justify-center px-4 py-10 text-slate-100">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl border border-slate-700/70 bg-slate-900/75 p-6 text-center shadow-2xl backdrop-blur-md sm:p-7">
        <div
          className={
            connection === "failed"
              ? "flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/35 bg-red-950/35 text-red-400"
              : "flex h-12 w-12 items-center justify-center rounded-xl border border-slate-600/70 bg-slate-800/80 text-slate-100"
          }
        >
          {connection === "failed" ? (
            <AlertTriangle className="h-6 w-6" />
          ) : connection === "connecting" || connection === "reconnecting" ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <ChessIcon className="h-6 w-6" />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 role="status" className="text-xl font-semibold tracking-tight text-slate-50">
            {headingText}
          </h1>
          {connection === "online" && (
            <p className="text-sm text-slate-300">
              You are <span className="font-semibold text-white">{roleText}</span> · Rapid 10+0
            </p>
          )}
          {(connection === "connecting" || connection === "reconnecting") && (
            <p className="text-sm text-slate-400">
              Hold on while we restore your room session.
            </p>
          )}
        </div>

        {connection === "online" && (
          <div className="flex w-full flex-col gap-3">
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/75 px-4 py-3.5">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Room Code
              </p>
              <span className="font-mono text-3xl font-bold tracking-[0.26em] text-slate-50 tabular-nums">
                {roomId}
              </span>
            </div>

            <Button
              type="button"
              onClick={copy}
              className="h-11 w-full gap-2 rounded-xl bg-slate-50 text-sm font-semibold text-slate-950 transition-colors hover:bg-white focus-visible:ring-slate-300"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              Copy Link
            </Button>

            {feedback && (
              <p
                aria-live="polite"
                className={
                  copied
                    ? "text-xs font-medium text-emerald-400"
                    : "text-xs font-medium text-amber-300"
                }
              >
                {feedback}
              </p>
            )}
          </div>
        )}

        {connection === "failed" && (
          <Button
            type="button"
            onClick={() => window.location.reload()}
            className="h-11 w-full gap-2 rounded-xl bg-slate-50 text-sm font-semibold text-slate-950 hover:bg-white focus-visible:ring-slate-300"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        )}

        <Link
          href="/?lobby=1"
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-slate-400 transition-colors hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to lobby
        </Link>
      </div>
    </main>
  )
}
