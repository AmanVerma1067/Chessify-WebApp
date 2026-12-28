"use client"

import { useDrag } from "react-dnd"
import { useGame } from "@/components/game-context"
import type { PieceSymbol, Color, Square } from "chess.js"

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
}

interface ChessPieceProps {
  type: PieceSymbol
  color: Color
  position: Square
}

export default function ChessPiece({ type, color, position }: ChessPieceProps) {
  const { assignedColor, canMove, selectPiece } = useGame()
  const canDrag = canMove && color === assignedColor

  const [{ isDragging }, drag] = useDrag({
    type: "piece",
    item: () => {
      selectPiece(position)
      return { type, color, position }
    },
    canDrag: () => canDrag,
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  })

  const pieceSrc = `/pieces/${color}${type}.png`
  const label = `${color === "w" ? "White" : "Black"} ${PIECE_NAMES[type]}`

  return (
    <div
      ref={(node) => {
        drag(node)
      }}
      className={`flex h-full w-full items-center justify-center transition-opacity duration-150 ${
        canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-default"
      } ${isDragging ? "opacity-35" : "opacity-100"}`}
      style={{ touchAction: "none" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={pieceSrc}
        alt={label}
        draggable={false}
        className="h-[84%] w-[84%] select-none object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.32)]"
      />
    </div>
  )
}
