"use client"

import { memo, useEffect, useMemo, useState } from "react"
import { Chess, type Square } from "chess.js"
import { StockfishWorker } from "@/lib/engine/worker"
import { reviewMove, score, type Report } from "@/lib/engine/analysis"
import { GameContext, useGame } from "./game-context"
import Chessboard from "./chessboard"
import PromotionDialog from "./promotion-dialog"
import { AmiAvatar } from "./player-avatars"
import { Button } from "./ui/button"

const important = (report?: Report) => report?.quality === "Mistake" || report?.quality === "Blunder"

function useReview() {
  const { history, result } = useGame()
  const [reports, setReports] = useState<Report[]>([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let engine: StockfishWorker | undefined
    async function run() {
      try {
        engine = new StockfishWorker(true)
        for (let i = 0; i < history.length; i++) {
          const draw = result?.reason === "threefold_repetition" && i === history.length - 1
          const report = await reviewMove(engine, history, i, signal, draw)
          signal.throwIfAborted()
          setReports((previous) => [...previous, report])
        }
      } catch {
        if (!signal.aborted) setFailed(true)
      } finally {
        engine?.close()
      }
    }
    void run()
    return () => controller.abort()
  }, [history, result])
  return { reports, failed }
}

const Position = memo(function Position({
  index,
  report,
  retry,
}: {
  index: number
  report?: Report
  retry: boolean
}) {
  const original = useGame()
  const move = original.history[index]
  const game = useMemo(() => new Chess(move?.before ?? original.fen), [move, original.fen])
  const [selected, select] = useState<Square | null>(null)
  const [promotion, promote] = useState<Square | null>(null)
  const [attempt, setAttempt] = useState("")
  const legalMoves = selected ? game.moves({ square: selected, verbose: true }) : []
  const best = game.moves({ verbose: true }).find((m) => m.lan === report?.best?.pv[0])
  const solved = !!best && attempt === best.lan
  const active = retry && !solved
  const side = game.turn()
  const value = {
    ...original,
    game,
    assignedColor: side,
    boardFlipped: retry && side === "b",
    canMove: active && !promotion,
    selectedPiece: selected,
    selectPiece: select,
    legalMoves,
    lastMove: original.history[index - 1],
    inCheck: game.inCheck(),
    makeMove(from: Square, to: Square, piece?: string) {
      if (!active) return
      const choices = game.moves({ square: from, verbose: true }).filter((m) => m.to === to)
      if (choices[0]?.promotion && !piece) {
        select(from)
        promote(to)
        return
      }
      const answer = choices.find((m) => m.promotion === piece)
      if (answer) setAttempt(answer.lan)
      select(null)
      promote(null)
    },
  }
  return (
    <GameContext.Provider value={value}>
      <Chessboard arrow={active ? undefined : best?.lan} />
      <div className="mt-2 min-h-10 text-center text-sm font-medium" aria-live="polite">
        {active
          ? attempt
            ? "Try another move."
            : "Find Ami’s top move."
          : best && (
              <span className="text-emerald-300">
                {solved ? "You found it! " : "Best move · "}
                {best.san}
              </span>
            )}
      </div>
      <PromotionDialog
        isOpen={!!promotion}
        color={side}
        onCancel={() => promote(null)}
        onPromote={(piece) => {
          if (selected && promotion) value.makeMove(selected, promotion, piece)
        }}
      />
    </GameContext.Provider>
  )
})

function evaluationLabel(report: Report | undefined, black: boolean, mate: boolean) {
  if (mate) return "Checkmate"
  const evaluation = report?.played
  if (!evaluation) return "—"
  const value = evaluation.value * (black ? -1 : 1)
  if (evaluation.unit === "mate") return (value > 0 ? "White" : "Black") + " mates in " + Math.abs(value)
  return (value > 0 ? "+" : "") + (value / 100).toFixed(2)
}

export default function Review() {
  const { history, setReviewing, status } = useGame()
  const { reports, failed } = useReview()
  const [index, setIndex] = useState(0)
  const [retry, setRetry] = useState(false)
  const move = history[index]
  const report = reports[index]
  const total = history.length
  const selected = Math.min(index, total - 1)
  const count = reports.filter(important).length
  function jump(i: number) {
    setIndex(i)
    setRetry(false)
  }
  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 text-foreground sm:p-6">
      <header className="mb-4 flex items-center gap-3">
        <AmiAvatar />
        <h1 className="flex-1 text-lg font-bold">Game review</h1>
        <Button variant="outline" onClick={() => setReviewing(false)}>
          Back to game
        </Button>
      </header>
      <div className="mx-auto grid max-w-[580px] gap-2 lg:max-w-none lg:grid-cols-[1.3fr_1fr] lg:gap-8">
        <section>
          <h2 className="mb-2 text-center text-sm font-semibold">
            {move
              ? (move.color === "w" ? "White" : "Black") + " to move · " + (index + 1) + " / " + total
              : status}
          </h2>
          <Position key={index + String(retry)} index={index} report={report} retry={retry} />
        </section>
        <section className="min-w-0 space-y-3 rounded-2xl border border-line bg-surface-panel p-3 sm:p-5">
          <div className="flex items-center justify-between gap-1">
            <Button variant="outline" disabled={!index} onClick={() => jump(index - 1)}>
              Prev
            </Button>
            <Button variant="outline" disabled={!report?.best} onClick={() => setRetry(!retry)}>
              {retry ? "Show answer" : "Retry position"}
            </Button>
            <Button variant="outline" disabled={!move} onClick={() => jump(index + 1)}>
              Next
            </Button>
          </div>
          {!retry && move && (
            <p className="text-sm">
              Played <b>{move.san}</b> ·{" "}
              <span className={important(report) ? "text-orange-300" : "text-emerald-300"}>
                {report?.quality ?? (failed ? "Unavailable" : "Analysing…")}
              </span>
            </p>
          )}
          {retry ? (
            <p className="text-sm text-muted-foreground">
              Play a move on the board. Your original game stays unchanged.
            </p>
          ) : (
            <>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Evaluation · White ↑ Black ↓</span>
                <span>{failed ? "Analysis stopped" : reports.length + " / " + total}</span>
              </div>
              <svg
                viewBox={"0 0 " + total * 10 + " 100"}
                preserveAspectRatio="none"
                role="img"
                aria-label="Position evaluation after each move"
                className="h-20 w-full rounded-lg bg-surface"
              >
                <path d={"M0 50 H" + total * 10} stroke="#718096" />
                {reports.map(({ played }, i) => {
                  if (!played) return null
                  const height =
                    Math.max(-49, Math.min(49, score(played) / 10)) * (history[i].color === "w" ? 1 : -1)
                  return (
                    <rect
                      key={i}
                      x={10 * i}
                      y={50 - Math.max(0, height)}
                      width="10"
                      height={Math.max(1, Math.abs(height))}
                      fill={i === selected ? "#ffb020" : height >= 0 ? "#6ee7b7" : "#94a3b8"}
                    />
                  )
                })}
              </svg>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>After {history[selected].san}</span>
                <strong className="text-foreground">
                  {evaluationLabel(
                    reports[selected],
                    history[selected].color === "b",
                    history[selected].san.endsWith("#"),
                  )}
                </strong>
              </div>
              <div className="flex items-center justify-between text-sm">
                <b>Critical moves · {count}</b>
                <button
                  className="min-h-10 text-orange-300 disabled:opacity-50"
                  disabled={!count}
                  onClick={() => {
                    const next = reports.findIndex((r, i) => i > index && important(r))
                    jump(next < 0 ? reports.findIndex(important) : next)
                  }}
                >
                  Next mistake →
                </button>
              </div>
              <div className="grid max-h-64 grid-cols-2 gap-1 overflow-auto">
                {history.map((m, i) => (
                  <button
                    key={i}
                    aria-current={i === index}
                    className="flex min-h-11 flex-wrap items-center justify-between rounded-md bg-surface-elevated px-2 text-xs aria-current:ring-1 aria-current:ring-inset aria-current:ring-emerald-300"
                    onClick={() => jump(i)}
                  >
                    <b>
                      {Math.floor(i / 2) + 1}
                      {i % 2 ? "…" : "."} {m.san}
                    </b>
                    <span className={important(reports[i]) ? "text-orange-300" : "text-muted-foreground"}>
                      {reports[i]?.quality}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="text-xs text-muted-foreground">
            Short local searches · Estimates can change with deeper analysis.
          </p>
        </section>
      </div>
    </main>
  )
}
