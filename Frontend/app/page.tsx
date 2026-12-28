"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { MotionConfig, motion } from "framer-motion"
import { AlertTriangle, ArrowLeft, Loader2 } from "lucide-react"
import { createRoom, validRoom } from "@/lib/pvpSocket"
import ChessGame from "@/components/chess-game"
import { ThemeProvider } from "@/components/theme-provider"
import { ChessIcon } from "@/components/chess-icon"
import { Button } from "@/components/ui/button"

type Screen = "landing" | "pvp-lobby" | "ai-game"

export default function Home() {
  return (
    <Suspense fallback={<div className="navy-chess-backdrop min-h-dvh" />}>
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
        <div className="min-h-dvh bg-[#020617] text-slate-100">
          {screen === "ai-game" ? (
            <ChessGame mode="ai" onHome={() => setScreen("landing")} />
          ) : (
            <main className="navy-chess-backdrop flex min-h-dvh flex-col items-center justify-center px-4 py-12 sm:px-6">
              {screen === "landing" ? (
                <div className="flex w-full max-w-md flex-col items-center gap-9 text-center">
                  <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="flex flex-col items-center gap-4"
                  >
                    <div className="relative">
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 scale-150 rounded-full bg-slate-300/10 blur-2xl"
                      />
                      <ChessIcon className="relative h-16 w-16 text-slate-100 drop-shadow-sm sm:h-20 sm:w-20" />
                    </div>
                    <h1 className="text-5xl font-extrabold tracking-tight text-slate-50 drop-shadow-sm sm:text-6xl">
                      Chessify
                    </h1>
                    <div className="space-y-1.5">
                      <p className="text-lg font-medium text-slate-200 sm:text-xl">
                        Play Chess. Master Strategy.
                      </p>
                      <p className="text-sm text-slate-400">
                        Challenge the AI or battle a friend head-to-head.
                      </p>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
                    className="flex w-full max-w-[290px] flex-col gap-3.5"
                  >
                    <Button
                      type="button"
                      onClick={() => setScreen("ai-game")}
                      className="h-14 w-full rounded-xl bg-slate-50 text-base font-semibold text-slate-950 shadow-lg shadow-slate-950/30 transition-colors hover:bg-white focus-visible:ring-slate-300 sm:text-lg"
                    >
                      Play vs AI
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setScreen("pvp-lobby")}
                      className="h-14 w-full rounded-xl border-slate-600/80 bg-slate-900/65 text-base font-semibold text-slate-100 backdrop-blur-sm transition-colors hover:border-slate-500 hover:bg-slate-800/85 hover:text-white focus-visible:ring-slate-400 sm:text-lg"
                    >
                      Play vs Friend
                    </Button>
                  </motion.div>

                  <footer className="mt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                    <span>Powered by Stockfish</span>
                    <span aria-hidden="true">·</span>
                    <span>Built by Aman Verma</span>
                    <span aria-hidden="true">·</span>
                    <a
                      href="/stockfish-notice.txt"
                      className="rounded-sm underline-offset-4 transition-colors hover:text-slate-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    >
                      Stockfish license and source
                    </a>
                  </footer>
                </div>
              ) : (
                <div className="flex w-full max-w-sm flex-col items-center gap-6">
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex flex-col items-center gap-2.5 text-center"
                  >
                    <ChessIcon className="h-12 w-12 text-slate-200" />
                    <h1 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
                      Play vs Friend
                    </h1>
                    <p className="text-sm text-slate-400">
                      Create a Rapid 10+0 room or join with a six-character code.
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.05, ease: "easeOut" }}
                    className="flex w-full flex-col gap-5 rounded-2xl border border-slate-700/70 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-md sm:p-6"
                  >
                    <Button
                      type="button"
                      onClick={createGame}
                      disabled={creating}
                      className="h-12 w-full rounded-xl bg-slate-50 text-base font-semibold text-slate-950 transition-colors hover:bg-white focus-visible:ring-slate-300"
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
                        className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/45 px-3 py-2 text-xs font-medium text-red-200"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{roomError}</span>
                      </p>
                    )}

                    <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-slate-700/70" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        or join with code
                      </span>
                      <div className="h-px flex-1 bg-slate-700/70" />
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
                        className="h-12 w-full rounded-xl border border-slate-600/80 bg-slate-950/75 px-4 text-center font-mono text-2xl font-semibold tracking-[0.32em] text-slate-50 placeholder:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={creating || !validRoom(joinCode)}
                        className="h-11 w-full rounded-xl border-slate-600/80 bg-slate-800/75 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-700/85 hover:text-white disabled:opacity-40"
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
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium text-slate-400 transition-colors hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to home
                    </button>
                  </motion.div>

                  <a
                    href="/stockfish-notice.txt"
                    className="rounded-sm text-xs text-slate-400 underline-offset-4 transition-colors hover:text-slate-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                  >
                    Stockfish license and source
                  </a>
                </div>
              )}
            </main>
          )}
        </div>
      </MotionConfig>
    </ThemeProvider>
  )
}
