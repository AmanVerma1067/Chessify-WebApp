export const presets = { Easy: 1320, Balanced: 1700, Challenge: 2000 } as const
export type Difficulty = keyof typeof presets
export function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === "string" && Object.hasOwn(presets, value)
}

// UCI has no request IDs. Only one command can own a response. Retire a
// cancelled worker so even a delayed bestmove cannot satisfy a later search.
export class StockfishWorker {
  private worker: Worker
  private ready: Promise<void>
  private rejectPending?: (reason: Error) => void
  private closed = false

  private analysis: boolean

  constructor(analysis = false) {
    this.analysis = analysis
    this.worker = new Worker("/engine/19.0.2/stockfish-19-lite-single.js")
    this.worker.onerror = this.worker.onmessageerror = () => this.close()
    this.ready = this.initialize()
    // Warming the engine may fail before the human plays.
    this.ready.catch(() => this.close())
  }

  private command(command: string, expected: string, timeout: number) {
    return new Promise<string[]>((resolve, reject) => {
      if (this.closed || this.rejectPending) return reject(Error("Engine unavailable"))
      const lines: string[] = []
      const timer = setTimeout(() => this.close(), timeout)
      const clear = () => {
        clearTimeout(timer)
        this.worker.onmessage = null
        this.rejectPending = undefined
      }
      this.rejectPending = (reason) => {
        clear()
        reject(reason)
      }
      this.worker.onmessage = (event) => {
        for (const line of String(event.data).trim().split(/\r?\n/)) {
          if (
            (this.analysis && line.startsWith("info depth ")) ||
            line.startsWith("option ") ||
            line.startsWith(expected)
          )
            lines.push(line)
          if (line.startsWith(expected)) {
            clear()
            resolve(lines)
            return
          }
        }
      }
      this.worker.postMessage(command)
    })
  }

  private async initialize() {
    const options = await this.command("uci", "uciok", 12000)
    const range = options
      .find((line) => line.startsWith("option name UCI_Elo type spin "))
      ?.match(/\bmin (\d+) max (\d+)/)
    if (
      !options.some((line) => /^option name UCI_LimitStrength type check\b/.test(line)) ||
      (!this.analysis &&
        (!range ||
          Object.values(presets).some((value) => value < Number(range[1]) || value > Number(range[2]))))
    )
      throw Error("Unsupported strength options")
    this.worker.postMessage("setoption name UCI_LimitStrength value " + !this.analysis)
    if (!this.analysis) this.worker.postMessage("setoption name UCI_Elo value " + presets.Balanced)
    this.worker.postMessage("ucinewgame")
    await this.command("isready", "readyok", 1500)
  }

  private current: Difficulty = "Balanced"

  private async run(signal: AbortSignal, execute: () => Promise<string[]>) {
    const cancel = () => this.close()
    signal.throwIfAborted()
    signal.addEventListener("abort", cancel, { once: true })
    try {
      await this.ready
      signal.throwIfAborted()
      if (this.closed || this.rejectPending) throw Error("Engine unavailable")
      return await execute()
    } finally {
      signal.removeEventListener("abort", cancel)
    }
  }

  async analyse(moves: string[], signal: AbortSignal, only?: string) {
    if (!this.analysis) throw Error("Analysis worker required")
    return this.run(signal, () => {
      this.worker.postMessage("position startpos moves " + moves.join(" "))
      return this.command(
        "go depth 10 nodes 40000 movetime 220" + (only ? " searchmoves " + only : ""),
        "bestmove ",
        3000,
      )
    })
  }

  async search(moves: string[], budget: number, signal: AbortSignal, difficulty: Difficulty = "Balanced") {
    if (this.analysis) throw Error("Play worker required")
    const lines = await this.run(signal, () => {
      if (!isDifficulty(difficulty)) throw Error("Invalid difficulty")
      if (this.current !== difficulty) {
        this.worker.postMessage("setoption name UCI_Elo value " + presets[difficulty])
        this.current = difficulty
      }
      this.worker.postMessage("position startpos moves " + moves.join(" "))
      return this.command("go depth 7 movetime " + budget, "bestmove ", 3000)
    })
    return lines.at(-1)?.split(/\s+/)[1] ?? ""
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.rejectPending?.(Error("Stockfish stopped or timed out"))
    this.worker.postMessage("stop")
    this.worker.terminate()
  }
}
