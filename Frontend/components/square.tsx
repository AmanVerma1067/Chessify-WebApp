"use client"

import type React from "react"
import type { Square as Coordinate } from "chess.js"
import { useDrop } from "react-dnd"
import { useGame } from "@/components/game-context"
import { cn } from "@/lib/utils"

interface SquareProps {
  isWhite: boolean
  position: Coordinate
  children: React.ReactNode
  isLastMove?: boolean
  isCheck?: boolean
  isSelected?: boolean
  isLegalMove?: boolean
  isCapture?: boolean
  rankLabel?: string
  fileLabel?: string
}

export default function Square({
  isWhite,
  position,
  children,
  isLastMove = false,
  isCheck = false,
  isSelected = false,
  isLegalMove = false,
  isCapture = false,
  rankLabel,
  fileLabel,
}: SquareProps) {
  const { makeMove, selectPiece, selectedPiece, assignedColor, game, canMove } = useGame()

  const [{ isOver, canDrop }, drop] = useDrop({
    accept: "piece",
    canDrop: (item: { position: Coordinate }) =>
      canMove && game.moves({ square: item.position, verbose: true }).some((m) => m.to === position),
    drop: (item: { position: Coordinate }) => {
      makeMove(item.position, position)
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
      canDrop: !!monitor.canDrop(),
    }),
  })

  const handleClick = () => {
    if (!canMove) return
    const piece = game.get(position)

    if (selectedPiece) {
      if (isLegalMove) {
        makeMove(selectedPiece, position)
      } else if (selectedPiece === position) {
        selectPiece(null)
      } else if (piece && piece.color === assignedColor) {
        selectPiece(position)
      } else {
        selectPiece(null)
      }
    } else if (piece && piece.color === assignedColor) {
      selectPiece(position)
    }
  }

  const coordColor = isWhite ? "var(--board-coord-on-light)" : "var(--board-coord-on-dark)"

  return (
    <div
      ref={(node) => {
        drop(node)
      }}
      role="gridcell"
      aria-label={position}
      data-position={position}
      data-square-color={isWhite ? "light" : "dark"}
      onClick={handleClick}
      className={cn(
        "relative flex aspect-square w-full items-center justify-center transition-[filter] duration-150",
        canMove ? "cursor-pointer" : "cursor-default",
        isOver && canDrop && "brightness-110",
      )}
      style={{
        backgroundColor: isWhite ? "var(--board-light)" : "var(--board-dark)",
        touchAction: "none",
      }}
    >
      {isLastMove && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: "var(--board-last-move)" }}
        />
      )}

      {isSelected && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: "var(--board-selected)",
            boxShadow: "inset 0 0 0 2.5px var(--board-selected-ring)",
          }}
        />
      )}

      {isCheck && (
        <span
          aria-hidden="true"
          className="board-check-indicator pointer-events-none absolute inset-0"
        />
      )}

      {isOver && canDrop && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{ boxShadow: "inset 0 0 0 3px var(--board-drop-ring)" }}
        />
      )}

      {rankLabel && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[3px] top-[2px] text-[9px] font-bold leading-none opacity-85 sm:left-1 sm:top-1 sm:text-[10px]"
          style={{ color: coordColor }}
        >
          {rankLabel}
        </span>
      )}

      {fileLabel && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[2px] right-[3px] text-[9px] font-bold leading-none opacity-85 sm:bottom-1 sm:right-1 sm:text-[10px]"
          style={{ color: coordColor }}
        >
          {fileLabel}
        </span>
      )}

      <div className="relative z-[1] flex h-full w-full items-center justify-center">
        {children}
      </div>

      {isLegalMove && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center"
        >
          {isCapture ? (
            <span
              className="h-[88%] w-[88%] rounded-full"
              style={{
                border: "clamp(3px, 0.9vw, 6px) solid var(--board-legal-ring)",
              }}
            />
          ) : (
            <span
              className="h-[30%] w-[30%] rounded-full"
              style={{ backgroundColor: "var(--board-legal-dot)" }}
            />
          )}
        </span>
      )}
    </div>
  )
}
