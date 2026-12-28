const test = require("node:test")
const assert = require("node:assert/strict")
const { createStore } = require("../db")

test("awaits each write and only finalizes once", async () => {
  const writes = []
  let writing = false
  const db = createStore({
    async query(sql, values) {
      assert.equal(writing, false)
      writing = true
      await new Promise((resolve) => setImmediate(resolve))
      writes.push(values)
      writing = false
      return { rowCount: 1 }
    },
  })
  db.recordGameStart("a")
  db.recordMove("a", 1, "e4", "fen", 555)
  db.recordGameEnd("a", "1-0", "resignation")
  await db.recordGameEnd("a", "aborted", "abandoned")
  assert.deepEqual(writes, [["a"], ["a", 1, "e4", "fen", 555], ["a", "1-0", "resignation"]])
})
test("failed ply prevents misleading analytics without disabling new games", async () => {
  const errors = [],
    writes = []
  const db = createStore(
    {
      async query(sql, values) {
        writes.push(values)
        if (values[1] === 1) throw Error("write failed")
        return { rowCount: 1 }
      },
    },
    (...args) => errors.push(args),
  )
  db.recordGameStart("a")
  db.recordMove("a", 1, "e4", "fen", 555)
  db.recordMove("a", 2, "e5", "fen", 555)
  await db.recordGameEnd("a", "1-0", "checkmate")
  await db.recordGameStart("b")
  assert.equal(errors.length, 1)
  assert.equal(errors[0][1].operation, "move")
  assert.deepEqual(
    writes.map((row) => row[0]),
    ["a", "a", "b"],
  )
})
test(
  "real Postgres schema, mover clock and immutable terminal result",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const { Client } = require("pg")
    const client = new Client({ connectionString: process.env.TEST_DATABASE_URL })
    await client.connect()
    try {
      await client.query("BEGIN")
      await client.query("CREATE SCHEMA chessify_test")
      await client.query("SET LOCAL search_path TO chessify_test")
      await client.query(require("node:fs").readFileSync(require.resolve("../schema.sql"), "utf8"))
      const errors = []
      const store = createStore(client, (...args) => errors.push(args))
      store.recordGameStart("id")
      store.recordMove("id", 1, "e4", "fen", 599991)
      await store.recordGameEnd("id", "1-0", "resignation")
      assert.equal(errors.length, 0)
      await store.recordGameEnd("id", "aborted", "abandoned")
      assert.equal(errors.length, 1)
      const data = await client.query(
        "SELECT result, time_remaining_ms FROM games JOIN moves USING (game_id)",
      )
      assert.deepEqual(data.rows, [{ result: "1-0", time_remaining_ms: 599991 }])
    } finally {
      await client.query("ROLLBACK")
      await client.end()
    }
  },
)
