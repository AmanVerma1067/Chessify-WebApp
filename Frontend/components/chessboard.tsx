"use client"

import type { Square as Coordinate } from "chess.js"
import { useGame } from "@/components/game-context"
import { useBoardTheme } from "@/components/board-theme"
import Square from "@/components/square"
import ChessPiece from "@/components/chess-piece"

function Arrow({ move, flipped }: { move: string; flipped: boolean }) {
  const point = (square: string) => {
    const x = square.charCodeAt(0) - 96.5
    const y = 8.5 - Number(square[1])
    return flipped ? [8 - x, 8 - y] : [x, y]
  }
  const [x, y] = point(move)
  const [toX, toY] = point(move.slice(2))
  const length = Math.hypot(toX - x, toY - y)
  const angle = Math.atan2(toY - y, toX - x) * 180 / Math.PI
  return <svg viewBox="0 0 8 8" aria-label={"Suggested move " + move}
    className="pointer-events-none absolute inset-0 z-20 h-full w-full drop-shadow-md">
    <path transform={`translate(${x} ${y}) rotate(${angle})`} fill="#ffb020" opacity=".92"
      d={`M0 -.09 H${length - .45} v-.18 L${length} 0 l-.45 .27 v-.18 H0 Z`} />
  </svg>
}

export default function Chessboard({ arrow }: { arrow?: string }) {
  const { inCheck, lastMove, legalMoves, selectedPiece, boardFlipped, game } = useGame()
  const boardTheme = useBoardTheme()
  const board = game.board()

  const legalMovesBySquare = new Map(legalMoves.map((move) => [move.to, move]))

  return (
    <div
      data-board-theme={boardTheme}
      className="relative mx-auto w-full rounded-xl p-1.5 sm:p-2 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
      style={{
        backgroundColor: "var(--board-frame)",
        border: "1px solid var(--board-frame-border)",
      }}
    >
      <div
        role="grid"
        aria-label="Chessboard"
        className="relative grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-[6px] select-none"
      >
        {arrow && <Arrow move={arrow} flipped={boardFlipped} />}
        {Array.from({ length: 8 }, (_, row) => {
          const displayRow = boardFlipped ? 7 - row : row
          const rankLabel = String(boardFlipped ? row + 1 : 8 - row)

          return (
            <div key={rankLabel} role="row" className="contents">
              {Array.from({ length: 8 }, (_, col) => {
                const displayCol = boardFlipped ? 7 - col : col
                const isLight = (displayRow + displayCol) % 2 === 0
                const fileLabel = String.fromCharCode(97 + displayCol)
                const position = `${fileLabel}${rankLabel}` as Coordinate
                const piece = board[displayRow][displayCol]

                const isLastMove = !!lastMove && (position === lastMove.from || position === lastMove.to)
                const isCheck = inCheck && piece?.type === "k" && piece.color === game.turn()
                const isSelected = position === selectedPiece
                const legalMove = legalMovesBySquare.get(position)
                const isLegalMove = Boolean(legalMove)
                const isCapture = Boolean(
                  legalMove && (legalMove.isCapture() || legalMove.isEnPassant()),
                )

                return (
                  <Square
                    key={position}
                    isWhite={isLight}
                    position={position}
                    isLastMove={isLastMove}
                    isCheck={isCheck}
                    isSelected={isSelected}
                    isLegalMove={isLegalMove}
                    isCapture={isCapture}
                    rankLabel={col === 0 ? rankLabel : undefined}
                    fileLabel={row === 7 ? fileLabel : undefined}
                  >
                    {piece && (
                      <ChessPiece
                        type={piece.type}
                        color={piece.color}
                        position={position}
                      />
                    )}
                  </Square>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
