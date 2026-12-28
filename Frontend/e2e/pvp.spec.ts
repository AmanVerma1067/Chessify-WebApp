import { test, expect, type Page } from "@playwright/test"

async function create(white: Page) {
  await white.goto("/")
  await white.getByRole("button", { name: "Play vs Friend" }).click()
  await white.getByRole("button", { name: "Create New Room" }).click()
  await expect(white.getByText("Waiting for opponent...")).toBeVisible()
  return white.url()
}
async function move(player: Page, from: string, to: string) {
  await player.locator('[data-position="' + from + '"]').tap()
  await player.locator('[data-position="' + to + '"]').tap()
}
test("mobile Black, spectator, refresh, chat, underpromotion and resignation", async ({ browser }) => {
  test.setTimeout(75000)
  const white = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const black = await browser.newPage({ hasTouch: true, viewport: { width: 360, height: 800 } })
  const guest = await browser.newPage()
  const errors: string[] = []
  const pages = [white, black, guest]
  for (const page of pages) page.on("worker", worker => errors.push(worker.url()))
  for (const page of pages) page.on("pageerror", (error) => errors.push(error.message))
  try {
    const url = await create(white)
    await black.goto("/?lobby=1")
    await black.getByPlaceholder("XXXXXX").fill(url.slice(-6).toLowerCase())
    await black.getByRole("button", { name: "Join Room" }).click()
    await expect(black.getByText("You: Black")).toBeVisible()
    await expect(white.getByText("You: White")).toBeVisible()
    await guest.goto(url)
    await expect(guest.getByText("Spectating", { exact: true })).toBeVisible()
    await move(white, "a2", "a4")
    for (const page of pages) await expect(page.getByText("a4", { exact: true })).toBeVisible()
    await move(black, "h7", "h5")
    for (const page of pages) await expect(page.getByText("h5", { exact: true })).toBeVisible()
    await black.reload()
    await expect(black.getByText("You: Black")).toBeVisible()
    await expect(black.getByText("a4", { exact: true })).toBeVisible()
    await guest.reload()
    await expect(guest.getByText("Spectating", { exact: true })).toBeVisible()
    for (const page of pages) await page.getByRole("tab", { name: "Player Chat" }).click()
    await guest.getByPlaceholder(/Spectating/).fill("Hi there")
    await guest.getByRole("button", { name: "Send message" }).click()
    for (const page of pages) {
      await expect(page.getByText("Hi there", { exact: true })).toHaveCount(1)
      await page.getByRole("tab", { name: "Moves" }).click()
    }
    for (const [i, uci] of ["a4a5", "h5h4", "a5a6", "h4h3", "a6b7", "h3g2"].entries()) {
      const player = i % 2 ? black : white
      await expect(player.getByText("Your Turn", { exact: true })).toBeVisible()
      await move(player, uci.slice(0, 2), uci.slice(2))
    }
    await expect(white.getByText("Your Turn", { exact: true })).toBeVisible()
    await move(white, "b7", "a8")
    await white.getByRole("button", { name: /Knight/ }).click()
    for (const page of pages)
      await expect(page.locator('[data-position="a8"] img')).toHaveAttribute("src", "/pieces/wn.png")
    await guest.getByRole("tab", { name: "Controls" }).click()
    await expect(guest.getByRole("button", { name: "Resign Game" })).toBeDisabled()
    await black.getByRole("tab", { name: "Controls" }).click()
    await black.getByRole("button", { name: "Resign Game" }).click()
    await black.getByRole("alertdialog").getByRole("button", { name: "Resign", exact: true }).click()
    for (const page of pages) await expect(page.getByText("White wins by resignation").first()).toBeVisible()
    expect(errors).toEqual([])
  } finally {
    for (const page of pages) await page.close()
  }
})

test("temporary disconnect restores the seat and both clients see checkmate", async ({ browser }) => {
  const w = await browser.newPage({ hasTouch: true })
  const b = await browser.newPage({ hasTouch: true })
  try {
    await b.goto(await create(w))
    await expect(b.getByText("You: Black")).toBeVisible()
    await b.evaluate(() => window.dispatchEvent(new Event("offline")))
    await expect(b.getByText("Reconnecting…")).toBeVisible()
    await expect(b.getByText("Reconnecting…")).toBeHidden({ timeout: 12000 })
    await expect(b.getByText("You: Black")).toBeVisible()
    for (const [i, uci] of ["f2f3", "e7e5", "g2g4", "d8h4"].entries()) {
      const player = i % 2 ? b : w
      await expect(player.getByText("Your Turn", { exact: true })).toBeVisible()
      await move(player, uci.slice(0, 2), uci.slice(2))
    }
    for (const page of [w, b]) await expect(page.getByText("Black wins by checkmate").first()).toBeVisible()
  } finally {
    await w.close()
    await b.close()
  }
})
