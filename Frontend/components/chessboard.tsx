"use client"

import type { Square as Coordinate } from "chess.js"
import { useGame } from "@/components/game-context"
import { useBoardTheme } from "@/components/board-theme"
import Square from "@/components/square"
import ChessPiece from "@/components/chess-piece"

export default function Chessboard() {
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
        className="grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-[6px] select-none"
      >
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
