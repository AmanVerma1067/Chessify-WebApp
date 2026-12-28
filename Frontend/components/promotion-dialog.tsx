"use client"

import { useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import type { Color } from "chess.js"
import type { Promotion } from "@/lib/chess/game"

const PROMOTION_PIECES: ReadonlyArray<{ type: Promotion; name: string }> = [
  { type: "q", name: "Queen" },
  { type: "r", name: "Rook" },
  { type: "b", name: "Bishop" },
  { type: "n", name: "Knight" },
]

interface PromotionDialogProps {
  isOpen: boolean
  color: Color
  onPromote: (piece: Promotion) => void
  onCancel: () => void
}

export default function PromotionDialog({
  isOpen,
  color,
  onPromote,
  onCancel,
}: PromotionDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const firstButtonRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const onCancelRef = useRef(onCancel)

  useEffect(() => {
    onCancelRef.current = onCancel
  }, [onCancel])

  useEffect(() => {
    if (!isOpen) return

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusTimer = window.setTimeout(() => firstButtonRef.current?.focus(), 0)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onCancelRef.current()
        return
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            "button:not([disabled]), [tabindex]:not([tabindex='-1'])",
          ),
        )
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)

    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener("keydown", onKeyDown)
      previousFocusRef.current?.focus()
      previousFocusRef.current = null
    }
  }, [isOpen])

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px]"
            onClick={onCancel}
            aria-hidden="true"
          />

          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="promotion-dialog-title"
            className="fixed inset-0 z-50 m-auto h-fit max-h-[92dvh] w-[min(92vw,340px)] overflow-y-auto rounded-2xl border border-line-strong bg-surface-panel p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          >
            <h2
              id="promotion-dialog-title"
              className="mb-1 text-center text-base font-semibold text-foreground"
            >
              Promote Pawn
            </h2>
            <p className="mb-4 text-center text-xs text-muted-foreground">
              Choose a piece to complete the move.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {PROMOTION_PIECES.map((piece, index) => (
                <button
                  key={piece.type}
                  ref={index === 0 ? firstButtonRef : undefined}
                  type="button"
                  onClick={() => onPromote(piece.type)}
                  className="flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-elevated p-3 text-foreground transition-colors hover:border-primary/50 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/pieces/${color}${piece.type}.png`}
                    alt=""
                    draggable={false}
                    className="h-12 w-12 object-contain select-none"
                  />
                  <span className="text-sm font-medium text-foreground">{piece.name}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="mt-3 h-10 w-full rounded-lg border border-line bg-transparent text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancel
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
