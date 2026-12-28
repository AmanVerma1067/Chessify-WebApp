"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { MotionConfig, motion } from "framer-motion"
import { AlertTriangle, ArrowLeft, Cpu, Loader2, Users } from "lucide-react"
import { createRoom, validRoom } from "@/lib/pvpSocket"
import ChessGame from "@/components/chess-game"
import { ThemeProvider } from "@/components/theme-provider"
import { ChessIcon } from "@/components/chess-icon"
import { Button } from "@/components/ui/button"

type Screen = "landing" | "pvp-lobby" | "ai-game"

export default function Home() {
  return (
    <Suspense fallback={<div className="studio-backdrop min-h-dvh" />}>
      <HomeContent />
    </Suspense>
  )
}

function HomeContent() {
  const params = useSearchParams()
  const [screen, setScreen] = useState<Screen>(params?.get("lobby") ? "pvp-lobby" : "landing")
  const [joinCode, setJoinCode] = useState("")
  const [creating, setCreating] = useState(false)
  const [roomError, setRoomError] = useState("")
  const router = useRouter()

  async function createGame() {
    if (creating) return
    setCreating(true)
    setRoomError("")
    try {
      router.push("/game/" + (await createRoom()))
    } catch {
      setRoomError("Room creation failed. Check your connection and try again.")
      setCreating(false)
    }
  }

  function joinGame() {
    if (!creating && validRoom(joinCode)) router.push("/game/" + joinCode)
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <MotionConfig reducedMotion="user">
        <div className="min-h-dvh bg-surface text-foreground">
          {screen === "ai-game" ? (
            <ChessGame mode="ai" onHome={() => setScreen("landing")} />
          ) : (
            <main className="studio-backdrop flex min-h-dvh flex-col justify-between px-4 py-8 sm:px-6">
              <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ChessIcon className="h-6 w-6 text-primary" />
                  <span className="text-base font-bold tracking-tight text-foreground">
                    Chessify
                  </span>
                </div>
                <span className="rounded-full border border-line bg-surface-panel/80 px-3 py-1 text-xs font-medium text-muted-foreground">
                  Rapid · Blitz · Live Rooms
                </span>
              </div>

              {screen === "landing" ? (
                <div className="mx-auto flex w-full max-w-md flex-col items-center gap-9 py-10 text-center">
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="flex flex-col items-center gap-4"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-surface-panel shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
                      <ChessIcon className="h-9 w-9 text-primary" />
                    </div>
                    <h1 className="text-5xl font-extrabold tracking-tight text-foreground sm:text-6xl">
                      Chessify
                    </h1>
                    <p className="max-w-xs text-base leading-relaxed text-muted-foreground">
                      Play focused chess against Stockfish in your browser or challenge a friend in a private room.
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
                    className="flex w-full max-w-xs flex-col gap-3"
                  >
                    <Button
                      type="button"
                      onClick={() => setScreen("ai-game")}
                      className="h-12 w-full justify-center gap-2.5 rounded-xl bg-primary text-base font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                    >
                      <Cpu className="h-4 w-4" />
                      Play vs AI
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setScreen("pvp-lobby")}
                      className="h-12 w-full justify-center gap-2.5 rounded-xl border-line-strong bg-surface-panel text-base font-semibold text-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
                    >
                      <Users className="h-4 w-4 text-muted-foreground" />
                      Play vs Friend
                    </Button>
                  </motion.div>
                </div>
              ) : (
                <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-6 py-8">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex flex-col items-center gap-2 text-center"
                  >
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">
                      Play vs Friend
                    </h1>
                    <p className="text-sm text-muted-foreground">
                      Start a Rapid 10+0 room or enter a six-character invite code.
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.05, ease: "easeOut" }}
                    className="flex w-full flex-col gap-5 rounded-2xl border border-line-strong bg-surface-panel/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-md sm:p-6"
                  >
                    <Button
                      type="button"
                      onClick={createGame}
                      disabled={creating}
                      className="h-12 w-full rounded-xl bg-primary text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      {creating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating room…
                        </>
                      ) : (
                        "Create New Room"
                      )}
                    </Button>

                    {roomError && (
                      <p
                        role="alert"
                        className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs font-medium text-red-200"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{roomError}</span>
                      </p>
                    )}

                    <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-line" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        or join with code
                      </span>
                      <div className="h-px flex-1 bg-line" />
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        joinGame()
                      }}
                      className="flex flex-col gap-3"
                    >
                      <label htmlFor="join-room-code" className="sr-only">
                        Six-character room code
                      </label>
                      <input
                        id="join-room-code"
                        type="text"
                        placeholder="XXXXXX"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.trim().toUpperCase())}
                        maxLength={6}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        className="h-12 w-full rounded-xl border border-line-strong bg-background px-4 text-center font-mono text-2xl font-semibold tracking-[0.32em] text-foreground placeholder:text-muted-foreground/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={creating || !validRoom(joinCode)}
                        className="h-11 w-full rounded-xl border-line-strong bg-surface-elevated text-sm font-semibold text-foreground transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-40"
                      >
                        Join Room
                      </Button>
                    </form>

                    <button
                      type="button"
                      disabled={creating}
                      onClick={() => {
                        setRoomError("")
                        setScreen("landing")
                      }}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to home
                    </button>
                  </motion.div>
                </div>
              )}

              <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-muted-foreground">
                <span>Powered by Stockfish</span>
                <span aria-hidden="true">·</span>
                <span>Built by Aman Verma</span>
                <span aria-hidden="true">·</span>
                <a
                  href="/stockfish-notice.txt"
                  className="underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                >
                  Stockfish license and source
                </a>
              </footer>
            </main>
          )}
        </div>
      </MotionConfig>
    </ThemeProvider>
  )
}
