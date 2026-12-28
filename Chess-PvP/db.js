// Gameplay is synchronous. Each game's writes form an independent ordered queue.
// After a failed write leave the game incomplete rather than publishing a partial result.
function createStore(pool, log = console.error) {
  const queues = new Map()
  function enqueue(id, operation, sql, params) {
    if (!pool) return
    const state = queues.get(id) ?? { tail: Promise.resolve(), failed: false, ending: false }
    if (state.ending) return state.tail
    state.ending = operation === "end"
    state.tail = state.tail.then(async () => {
      if (state.failed) return
      try {
        const response = await pool.query(sql, [id, ...params])
        if (response.rowCount !== 1) throw Error("Unexpected write count")
      } catch (error) {
        state.failed = true
        log("[DB] Incomplete game", { gameId: id, operation, code: error.code ?? "write_failed" })
      }
    })
    if (state.ending) state.tail = state.tail.finally(() => queues.delete(id))
    queues.set(id, state)
    return state.tail
  }

  return {
    recordGameStart(id) {
      return enqueue(
        id,
        "start",
        "INSERT INTO games (game_id,time_control,result) VALUES ($1,'rapid_10m','in_progress')",
        [],
      )
    },
    recordMove(id, ply, san, fen, ms) {
      return enqueue(
        id,
        "move",
        `INSERT INTO moves (game_id,ply_number,san,fen_after,time_remaining_ms)
        VALUES ($1,$2,$3,$4,$5)`,
        [ply, san, fen, ms],
      )
    },
    recordGameEnd(id, result, reason) {
      return enqueue(
        id,
        "end",
        `UPDATE games SET result=$2,termination_reason=$3,updated_at=NOW()
        WHERE game_id=$1 AND result='in_progress'`,
        [result, reason],
      )
    },
  }
}

function configuredStore() {
  if (process.env.PERSIST_GAMES !== "true") return createStore(null)
  if (!process.env.DATABASE_URL) {
    console.warn("[DB] Missing DATABASE_URL. Persistence disabled.")
    return createStore(null)
  }
  try {
    const { Pool } = require("pg")
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 3000,
      query_timeout: 5000,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : false,
    })
    pool.on("error", (error) => console.error("[DB] Idle client error", error.code))
    return createStore(pool)
  } catch {
    console.error("[DB] Invalid PostgreSQL configuration. Persistence disabled.")
    return createStore(null)
  }
}
module.exports = { createStore, ...configuredStore() }
