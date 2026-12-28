"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ChevronDown, Info, X } from "lucide-react"
import { presets } from "@/lib/engine/worker"
import { useGame } from "./game-context"
import { cn } from "@/lib/utils"

export function AmiAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 shadow-[0_2px_10px_rgba(20,184,166,0.3)] ring-1 ring-white/25",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
      >
        {/* Stylized friendly knight silhouette */}
        <path
          d="M7.5 19h9l-1-3.2c-.3-1 .1-2 .8-2.8l1.2-1.4c.5-.6.6-1.4.2-2.1L16.5 7.5 15 6.8l-.6-1.6-2 1.2c-.5-.1-1.1-.1-1.6.1C9 7.2 7.8 8.9 7.5 11l-.3 1.4 1.8.4.4 1.5-2.1 2.2.2 2.5Z"
          fill="currentColor"
          fillOpacity="0.96"
        />
        <circle cx="13.2" cy="9.2" r="0.95" fill="#0f172a" />
        {/* Warm playful amber spark */}
        <circle cx="18.2" cy="5.5" r="1.4" fill="#fbbf24" />
      </svg>
    </span>
  )
}

export function HumanAvatar({
  side,
  className,
}: {
  side: "w" | "b"
  className?: string
}) {
  const isWhite = side === "w"
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1",
        isWhite
          ? "bg-gradient-to-br from-slate-100 via-sky-100 to-indigo-200 text-slate-900 ring-white/40"
          : "bg-gradient-to-br from-slate-700 via-slate-800 to-indigo-950 text-slate-100 ring-white/20",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <circle cx="12" cy="8.2" r="3.4" fill="currentColor" />
        <path
          d="M6.2 18.6c.4-3.1 2.8-5.1 5.8-5.1s5.4 2 5.8 5.1c.1.5-.3.9-.8.9H7c-.5 0-.9-.4-.8-.9Z"
          fill="currentColor"
        />
      </svg>
    </span>
  )
}

export function AmiStrengthDisclosure() {
  const { difficulty, boardFlipped } = useGame()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("pointerdown", onPointerDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("pointerdown", onPointerDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="inline-flex items-center">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-[11px] font-medium text-teal-300 transition-colors hover:border-teal-400/50 hover:bg-teal-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Info className="h-3 w-3 shrink-0" />
        <span>Reveal strength</span>
        <ChevronDown
          className={cn("h-3 w-3 shrink-0 transition-transform duration-150", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label="Ami engine strength details"
          className={cn(
            "absolute left-0 z-30 max-h-[65dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-xl border border-line-strong bg-surface-panel p-3.5 text-left shadow-[0_18px_45px_rgba(0,0,0,0.65)]",
            boardFlipped ? "bottom-full mb-1.5" : "top-full mt-1.5",
          )}
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-foreground">Ami’s Configured Strength</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-teal-300 tabular-nums">
                UCI Elo {presets[difficulty]} <span className="font-sans text-[11px] font-normal text-muted-foreground">(configured limit)</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close strength details"
              className="-mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <dl className="space-y-1.5 border-t border-line pt-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Primary engine</dt>
              <dd className="font-medium text-foreground">Stockfish 19 Lite WASM</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Search ceiling</dt>
              <dd className="font-mono text-foreground tabular-nums">depth 7 · max 350 ms</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Backup chain</dt>
              <dd className="text-right font-medium text-foreground">
                Book → SF 17.1 → Minimax (d2)
              </dd>
            </div>
          </dl>

          <p className="mt-2.5 border-t border-line pt-2 text-[11px] leading-relaxed text-muted-foreground">
            {difficulty} applies from the next Stockfish search. Book and Minimax ignore this limit. It is not an independently measured or calibrated human-equivalent rating.
          </p>
        </div>
      )}
    </div>
  )
}
