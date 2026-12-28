import { test } from "node:test"
import assert from "node:assert/strict"
import { StockfishWorker } from "../lib/engine/worker.ts"

// Drive the message boundary deterministically. The Playwright suite also runs
// the real WASM binary in a production build.
function installWorker(t) {
  const previous = globalThis.Worker
  const workers = []
  globalThis.Worker = class {
    commands = []
    constructor() {
      workers.push(this)
    }
    postMessage(line) {
      this.commands.push(line)
      if (line === "uci")
        queueMicrotask(() =>
          this.line(
            "option name UCI_LimitStrength type check\noption name UCI_Elo type spin min 1320 max 3190\nuciok",
          ),
        )
      if (line === "isready") queueMicrotask(() => this.line("readyok"))
    }
    line(data) {
      this.onmessage?.({ data })
    }
    terminate() {
      this.terminated = true
    }
  }
  t.after(() => {
    globalThis.Worker = previous
  })
  return workers
}
test("UCI readiness, recreational settings, move history and promotion", async (t) => {
  const workers = installWorker(t)
  const engine = new StockfishWorker()
  const pending = engine.search(["e2e4"], 350, new AbortController().signal)
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(workers[0].commands, [
    "uci",
    "setoption name UCI_LimitStrength value true",
    "setoption name UCI_Elo value 1700",
    "ucinewgame",
    "isready",
    "position startpos moves e2e4",
    "go depth 7 movetime 350",
  ])
  workers[0].line("bestmove a2a1n ponder a1b3")
  assert.equal(await pending, "a2a1n")
  engine.close()
})
test("late bestmove after cancellation cannot resolve a new search", async (t) => {
  const workers = installWorker(t)
  const controller = new AbortController()
  const engine = new StockfishWorker()
  const pending = engine.search(["e2e4"], 350, controller.signal)
  await new Promise((resolve) => setImmediate(resolve))
  controller.abort()
  await assert.rejects(pending)
  assert.equal(workers[0].commands.at(-1), "stop")
  assert.ok(workers[0].terminated)
  const second = new StockfishWorker()
  const fresh = second.search(["d2d4"], 350, new AbortController().signal)
  await new Promise((resolve) => setImmediate(resolve))
  workers[0].line("bestmove e7e5")
  workers[1].line("bestmove d7d5")
  assert.equal(await fresh, "d7d5")
  second.close()
})
test("unresponsive search is bounded and terminates the worker", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const workers = installWorker(t)
  const pending = new StockfishWorker().search(["e2e4"], 350, new AbortController().signal)
  await new Promise((resolve) => setImmediate(resolve))
  t.mock.timers.tick(3001)
  await assert.rejects(pending, /timed out/)
  assert.ok(workers[0].terminated)
})
test("preset changes precede the next search", async t => {
  const workers = installWorker(t)
  const engine = new StockfishWorker()
  const worker = {engine, raw: workers[0]}
  for (const [difficulty, elo] of [["Easy", 1320], ["Challenge", 2000]]) {
    const pending = worker.engine.search([], 350, new AbortController().signal, difficulty)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(worker.raw.commands.at(-3), "setoption name UCI_Elo value " + elo)
    worker.raw.line("bestmove e2e4")
    await pending
  }
  worker.engine.close()
})
test("analysis is unrestricted and collects PVs separately", async t => {
  const workers = installWorker(t)
  const engine = new StockfishWorker(true)
  const pending = engine.analyse([], new AbortController().signal, "a2a4")
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(workers[0].commands.includes("setoption name UCI_LimitStrength value false"))
  assert.match(workers[0].commands.at(-1), /searchmoves a2a4$/)
  workers[0].line("info depth 9 score cp 3 pv a2a4\nbestmove a2a4")
  assert.equal((await pending).length, 2)
  engine.close()
})
test("unsupported strength controls cannot start a full-strength game", async t => {
  const workers = installWorker(t)
  const engine = new StockfishWorker()
  workers[0].line("option name UCI_Elo type spin min 1500 max 3000\nuciok")
  await assert.rejects(engine.search([], 350, new AbortController().signal, "Easy"), /Unsupported/)
  assert.equal(workers[0].commands.some(command => command.startsWith("go ")), false)
  assert.ok(workers[0].terminated)
})
