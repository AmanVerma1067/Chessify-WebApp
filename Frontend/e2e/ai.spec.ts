import { test, expect, type Page } from "@playwright/test"

async function start(page: Page) {
  await page.goto("/")
  await page.getByRole("button", { name: "Play vs AI" }).click()
}
async function play(page: Page, from: string, to: string) {
  await page.locator('[data-position="' + from + '"]').click()
  await page.locator('[data-position="' + to + '"]').click()
}
test("production WASM loads, plays two legal moves and supports repeated undo", async ({ page }) => {
  const requests: string[] = []
  page.on("request", (req) => requests.push(req.url()))
  const wasm = page.waitForResponse((r) => r.url().endsWith(".wasm"))
  await start(page)
  expect((await wasm).headers()["content-type"]).toContain("application/wasm")
  await play(page, "e2", "e4")
  await expect(page.getByText("e4", { exact: true })).toBeVisible()
  await expect(page.locator('[data-current-move="true"]')).not.toHaveText("e4")
  await play(page, "g1", "f3")
  await expect(page.getByText("Nf3", { exact: true })).toBeVisible()
  await expect(page.locator('[data-current-move="true"]')).not.toHaveText("Nf3")
  expect(requests.filter((url) => url.endsWith(".wasm"))).toHaveLength(1)
  expect(requests.some((url) => url.includes("/api/chess"))).toBe(false)
  await page.getByRole("tab", { name: "Controls" }).click()
  const undo = page.getByRole("button", { name: "Undo Last Move" })
  await undo.click()
  await undo.click()
  await expect(undo).toBeDisabled()
  await expect(page.locator('[data-position="e2"] img')).toBeVisible()
})
test("worker error and offline Flask show retry, without random moves", async ({ page }) => {
  await page.route("**/*.wasm", (route) => route.abort())
  await page.route("**/api/chess", (route) => route.fulfill({ status: 503, json: { error: "offline" } }))
  await start(page)
  await play(page, "e2", "e4")
  const retry = page.getByRole("button", { name: "Retry" })
  await expect(retry).toBeVisible({ timeout: 16000 })
  await page.unroute("**/*.wasm")
  await retry.click()
  await expect(page.locator('[data-current-move="true"]')).not.toHaveText("e4")
  await expect(retry).toBeHidden()
})

test("browser falls back through the real Next proxy to local Flask", async ({ page }) => {
  test.skip(process.env.TEST_FLASK !== "1", "Requires the local Python environment")
  await page.route("**/*lite-single.js", (route) => route.abort())
  await start(page)
  const response = page.waitForResponse("**/api/chess")
  await play(page, "a2", "a3")
  const data = await (await response).json()
  expect(["stockfish", "minimax"]).toContain(data.source)
  await expect(page.locator('[data-current-move="true"]')).not.toHaveText("a3")
})

for (const action of ["Undo Last Move", "New Game", "Resign Game"]) {
  test(action + " cancels a pending fallback", async ({ page }) => {
    await page.route("**/*lite-single.js", (route) => route.abort())
    let release!: () => void
    const pending = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route("**/api/chess", async (route) => {
      await pending
      await route.fulfill({ json: { move: "e7e5" } })
    })
    await start(page)
    const request = page.waitForRequest("**/api/chess")
    await play(page, "e2", "e4")
    await request
    await page.getByRole("tab", { name: "Controls" }).click()
    const cancelled = page.waitForEvent("requestfailed", (req) => req.url().endsWith("/api/chess"))
    await page.getByRole("button", { name: action, exact: true }).click()
    if (action !== "Undo Last Move") {
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: action === "New Game" ? "New Game" : "Resign", exact: true })
        .click()
    }
    await cancelled
    release()
    await expect(page.locator('[data-position="e7"] img')).toBeVisible()
    if (action === "Resign Game")
      await expect(page.getByText("Black wins by resignation").first()).toBeVisible()
    else await expect(page.locator('[data-position="e2"] img')).toBeVisible()
  })
}

test("proxy rejects invalid input and checks position against history", async ({ request }) => {
  expect((await request.get("/api/chess")).status()).toBe(405)
  for (const data of [{ fen: "bad" }, { fen: "7k/8/6K1/8/8/8/8/8 b - - 0 1", moves: ["e2e4"] }]) {
    expect((await request.post("/api/chess", { data })).status()).toBe(400)
  }
  expect((await request.post("/api/chess", { data: { fen: "7k/8/6K1/8/8/8/8/8 b - - 0 1" } })).status()).toBe(
    422,
  )
})

test("drag to move and retry an illegal fallback without applying it", async ({ page }) => {
  await page.route("**/*lite-single.js", (route) => route.abort())
  await page.route("**/api/chess", (route) => route.fulfill({ json: { move: "e7e4" } }))
  await start(page)
  await page.locator('[data-position="e2"] img').dragTo(page.locator('[data-position="e4"]'))
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible()
  await expect(page.locator('[data-position="e4"] img')).toHaveAttribute("src", "/pieces/wp.png")
  await expect(page.locator('[data-position="e7"] img')).toHaveAttribute("src", "/pieces/bp.png")
})

test("changing difficulty during a reply keeps the game and persists", async ({ page }) => {
  await start(page)
  const preset = page.getByLabel("Ami difficulty")
  await expect(preset).toHaveValue("Balanced")
  await preset.selectOption("Easy")
  await play(page, "e2", "e4")
  await preset.selectOption("Challenge")
  await expect(page.locator('[data-current-move="true"]')).not.toHaveText("e4")
  await expect(page.locator('[data-position="e4"] img')).toBeVisible()
  await start(page)
  await expect(preset).toHaveValue("Challenge")
  await page.getByRole("button", { name: /Reveal strength/ }).click()
  await expect(page.getByRole("region", { name: "Ami engine strength details" })).toContainText(
    "UCI Elo 2000",
  )
})

test("review and retry use separate WASM analysis and leave history intact", async ({ page }) => {
  await start(page)
  await play(page, "a2", "a3")
  await expect(page.locator('[data-current-move="true"]')).not.toHaveText("a3")
  await page.getByRole("tab", { name: "Controls" }).click()
  await page.getByRole("button", { name: "Resign Game" }).click()
  await page.getByRole("button", { name: "Resign", exact: true }).click()
  await page.getByRole("button", { name: "Review Game" }).click()
  await expect(page.getByText(/Best move ·/)).toBeVisible({ timeout: 15000 })
  const move = (await page.locator("svg[aria-label^='Suggested move']").getAttribute("aria-label"))!
    .split(" ")
    .pop()!
  await page.getByRole("button", { name: "Retry position" }).click()
  await play(page, move.slice(0, 2), move.slice(2, 4))
  await expect(page.getByText(/You found it/)).toBeVisible()
  await page.getByRole("button", { name: "Next", exact: true }).click()
  await expect(page.getByText(/Black to move/)).toBeVisible()
  await page.getByRole("button", { name: "Back to game" }).click()
  await expect(page.locator('[data-position="a3"] img')).toBeVisible()
})

for (const width of [360, 390])
  test("opt-in coaching and rapid practice at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 })
    await start(page)
    await page.getByLabel("Time control").click()
    await page.getByRole("option", { name: "Rapid 15+10" }).click()
    const coach = page.getByRole("button", { name: "Coach", exact: true })
    await expect(coach).toHaveAttribute("aria-pressed", "false")
    await coach.click()
    const arrow = page.locator("svg[aria-label^='Suggested move']")
    for (const n of [1, 2, 3]) {
      await expect(arrow).toHaveCount(0)
      await page.getByRole("button", { name: "Hint " + n + "/3" }).click({ timeout: 15000 })
    }
    await expect(arrow).toBeVisible()
    if (process.env.SHOT_DIR)
      await page.screenshot({ path: process.env.SHOT_DIR + "/coach-" + width + ".png" })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await coach.click()
    await expect(arrow).toHaveCount(0)
  })

test("review finds the missed mate defence in a completed game", async ({ page }) => {
  test.setTimeout(60000)
  const replies = ["e7e5", "b8c6", "g8f6"]
  await page.route("**/*lite-single.js", (route) => route.abort(), { times: 1 })
  await page.route("**/api/chess", (route) => route.fulfill({ json: { move: replies.shift() } }))
  await start(page)
  for (const [from, to, san] of [
    ["e2", "e4", "e4"],
    ["f1", "c4", "Bc4"],
    ["d1", "h5", "Qh5"],
  ]) {
    await play(page, from, to)
    await expect(page.locator('[data-current-move="true"]')).not.toHaveText(san)
  }
  await play(page, "h5", "f7")
  await page.getByRole("button", { name: "Review Game" }).click()
  const blunder = page.getByRole("button", { name: /Nf6.*Blunder/ })
  await expect(blunder).toBeVisible({ timeout: 20000 })
  await blunder.click()
  await expect(page.getByText("White mates in 1")).toBeVisible()
  await expect(page.getByText("7 / 7", { exact: true })).toBeVisible()
  if (process.env.SHOT_DIR) {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.screenshot({ path: process.env.SHOT_DIR + "/review.png" })
    await page.setViewportSize({ width: 360, height: 800 })
    await page.screenshot({ path: process.env.SHOT_DIR + "/review-mobile.png", fullPage: true })
  }
  await page.getByRole("button", { name: "Next", exact: true }).click()
  await expect(page.getByText("Checkmate", { exact: true })).toBeVisible()
})
