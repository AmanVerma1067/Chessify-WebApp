"use client"

import { useParams } from "next/navigation"
import ChessGame from "@/components/chess-game"
import { ThemeProvider } from "@/components/theme-provider"

export default function GamePage() {
  const params = useParams<{ gameId: string }>()
  const gameId = (params?.gameId ?? "").toUpperCase()
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <div className="min-h-dvh bg-surface text-foreground">
        <ChessGame key={gameId} mode="pvp" gameId={gameId} />
      </div>
    </ThemeProvider>
  )
}
