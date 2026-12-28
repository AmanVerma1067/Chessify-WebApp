// components/promotion-dialog.tsx
"use client"

import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { Card } from "@/components/ui/card"

interface PromotionDialogProps {
  isOpen: boolean
  color: "w" | "b"
  onPromote: (piece: "q" | "r" | "b" | "n") => void
  onCancel: () => void

}

export default function PromotionDialog({
  isOpen,
  color,
  onPromote,
  onCancel
}: PromotionDialogProps) {
  const pieces = [
    { type: "q", name: "Queen" },
    { type: "r", name: "Rook" },
    { type: "b", name: "Bishop" },
    { type: "n", name: "Knight" }
  ] as const

  const getPieceImage = (type: string) => {
    return `/pieces/${color}${type}.png`
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onCancel}
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            role="dialog"
            aria-modal="true"
            aria-label="Choose promotion piece"
            className="fixed inset-0 m-auto z-50 w-[min(92vw,320px)] h-fit max-h-[95dvh] overflow-y-auto"
          >
            <Card className="p-4 bg-gray-800/95 backdrop-blur-sm border-gray-600 shadow-2xl">
              <h3 className="text-lg font-semibold text-white mb-4 text-center">
                Choose Promotion Piece
              </h3>
              
              <div className="grid grid-cols-2 gap-3">
                {pieces.map((piece) => (
                  <motion.button
                    key={piece.type}
                    onClick={() => onPromote(piece.type)}
                    className="flex flex-col items-center p-3 rounded-lg bg-gray-700/50 hover:bg-gray-600/70 transition-colors border border-gray-600 hover:border-gray-500"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Image width={48} height={48}
                      src={getPieceImage(piece.type) || "/placeholder.svg"}
                      alt={piece.name}
                      className="w-12 h-12 mb-2"
                      draggable={false}
                    />
                    <span className="text-sm text-gray-200 font-medium">
                      {piece.name}
                    </span>
                  </motion.button>
                ))}
              </div>

              <button
                onClick={onCancel}
                className="w-full mt-4 px-4 py-2 text-sm bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </Card>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}