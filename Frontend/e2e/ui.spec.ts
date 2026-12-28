import { test, expect, type Page } from "@playwright/test"

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800, hasTouch: true },
  { name: "mobile-390", width: 390, height: 844, hasTouch: true },
  { name: "tablet-768", width: 768, height: 1024, hasTouch: true },
  { name: "desktop-1280", width: 1280, height: 800, hasTouch: false },
] as const

async function startAi(page: Page) {
  await page.goto("/")
  await page.getByRole("button", { name: "Play vs AI" }).click()
  await expect(page.locator('[data-board-theme]')).toBeVisible()
}

async function selectBoardTheme(page: Page, label: string) {
  await page.getByRole("combobox", { name: "Board theme" }).click()
  await page.getByRole("option", { name: label }).click()
}

test("default Classic Green theme, persistence, invalid fallback, and orientation invariant", async ({
  page,
}) => {
  await startAi(page)

  // Default theme is Classic Green (#BBF7D0 / #15803D)
  const board = page.locator("[data-board-theme]")
  await expect(board).toHaveAttribute("data-board-theme", "classic")
  await expect(page.locator('[data-position="a1"]')).toHaveCSS("background-color", "rgb(21, 128, 61)")
  await expect(page.locator('[data-position="a1"]')).toHaveAttribute("data-square-color", "dark")
  await expect(page.locator('[data-position="h1"]')).toHaveCSS("background-color", "rgb(187, 247, 208)")

  // Flip board: a1 must remain dark
  await page.getByRole("tab", { name: "Controls" }).click()
  await page.getByRole("button", { name: "Flip Board" }).click()
  await expect(page.locator('[data-position="a1"]')).toHaveAttribute("data-square-color", "dark")
  await expect(page.locator('[data-position="a1"]')).toHaveCSS("background-color", "rgb(21, 128, 61)")

  // Switch themes and verify exact swatch colors
  await selectBoardTheme(page, "Ocean Blue")
  await expect(board).toHaveAttribute("data-board-theme", "ocean")
  await expect(page.locator('[data-position="a1"]')).toHaveCSS("background-color", "rgb(57, 119, 165)")
  await expect(page.locator('[data-position="h1"]')).toHaveCSS("background-color", "rgb(220, 234, 245)")

  await selectBoardTheme(page, "Walnut")
  await expect(board).toHaveAttribute("data-board-theme", "walnut")
  await expect(page.locator('[data-position="a1"]')).toHaveCSS("background-color", "rgb(181, 136, 99)")
  await expect(page.locator('[data-position="h1"]')).toHaveCSS("background-color", "rgb(240, 217, 181)")

  await selectBoardTheme(page, "Slate")
  await expect(board).toHaveAttribute("data-board-theme", "slate")
  await expect(page.locator('[data-position="a1"]')).toHaveCSS("background-color", "rgb(100, 116, 139)")
  await expect(page.locator('[data-position="h1"]')).toHaveCSS("background-color", "rgb(215, 222, 232)")

  // Persistence across reload
  await page.reload()
  await page.getByRole("button", { name: "Play vs AI" }).click()
  await expect(page.locator("[data-board-theme]")).toHaveAttribute("data-board-theme", "slate")

  // Invalid stored value falls back cleanly to Classic Green
  await page.evaluate(() => {
    window.localStorage.setItem("chessify.boardTheme", "invalid-theme")
  })
  await page.reload()
  await page.getByRole("button", { name: "Play vs AI" }).click()
  await expect(page.locator("[data-board-theme]")).toHaveAttribute("data-board-theme", "classic")
})

test("switching board theme while AI is thinking preserves active game state", async ({ page }) => {
  await page.route("**/*lite-single.js", (route) => route.abort())
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/api/chess", async (route) => {
    await gate
    await route.fulfill({ json: { move: "e7e5", source: "stockfish" } })
  })

  await startAi(page)
  const pendingReq = page.waitForRequest("**/api/chess")
  await page.locator('[data-position="e2"]').click()
  await page.locator('[data-position="e4"]').click()
  await pendingReq

  await selectBoardTheme(page, "Walnut")
  await expect(page.locator("[data-board-theme]")).toHaveAttribute("data-board-theme", "walnut")
  await expect(page.locator('[data-position="e4"] img')).toHaveAttribute("src", "/pieces/wp.png")

  release()
  await expect(page.locator('[data-position="e5"] img')).toHaveAttribute("src", "/pieces/bp.png")
  await expect(page.locator("[data-board-theme]")).toHaveAttribute("data-board-theme", "walnut")
})

test("switching board theme in PvP preserves seat and active connection", async ({ browser }) => {
  const white = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const black = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  try {
    await white.goto("/")
    await white.getByRole("button", { name: "Play vs Friend" }).click()
    await white.getByRole("button", { name: "Create New Room" }).click()
    await expect(white.getByText("Waiting for opponent...")).toBeVisible()
    const roomUrl = white.url()

    await black.goto(roomUrl)
    await expect(white.getByText("You: White")).toBeVisible()
    await expect(black.getByText("You: Black")).toBeVisible()

    // White makes a move, then switches theme
    await white.locator('[data-position="d2"]').click()
    await white.locator('[data-position="d4"]').click()
    await expect(black.getByText("d4", { exact: true })).toBeVisible()

    await selectBoardTheme(white, "Ocean Blue")
    await expect(white.locator("[data-board-theme]")).toHaveAttribute("data-board-theme", "ocean")
    await expect(white.getByText("You: White")).toBeVisible()
    await expect(white.getByText("Reconnecting…")).toBeHidden()
    await expect(white.getByText("d4", { exact: true })).toBeVisible()

    // Black replies immediately — connection stayed intact
    await black.locator('[data-position="d7"]').tap()
    await black.locator('[data-position="d5"]').tap()
    await expect(white.getByText("d5", { exact: true })).toBeVisible()
    await expect(white.locator("[data-board-theme]")).toHaveAttribute("data-board-theme", "ocean")
  } finally {
    await white.close()
    await black.close()
  }
})

for (const vp of VIEWPORTS) {
  test(`responsive layout has no overflow and shows board and clocks at ${vp.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: vp.hasTouch,
    })
    const page = await context.newPage()
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    try {
      await page.goto("/")
      const landingOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(landingOverflow).toBe(false)

      await page.getByRole("button", { name: "Play vs AI" }).click()
      await expect(page.locator("[data-board-theme]")).toBeVisible()

      const gameOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(gameOverflow).toBe(false)

      const boardBox = await page.locator('[role="grid"][aria-label="Chessboard"]').boundingBox()
      const whiteClockBox = await page.locator('[aria-label="White clock"]').boundingBox()
      const blackClockBox = await page.locator('[aria-label="Black clock"]').boundingBox()
      expect(boardBox).not.toBeNull()
      expect(whiteClockBox).not.toBeNull()
      expect(blackClockBox).not.toBeNull()

      // Board fits cleanly within the horizontal viewport
      expect(boardBox!.x).toBeGreaterThanOrEqual(0)
      expect(boardBox!.x + boardBox!.width).toBeLessThanOrEqual(vp.width + 1)
      // Clocks visible and sized cleanly
      expect(whiteClockBox!.height).toBeGreaterThanOrEqual(32)
      expect(blackClockBox!.height).toBeGreaterThanOrEqual(32)

      // Above-the-fold check for desktop and phone viewports
      if (vp.name === "desktop-1280" || vp.name === "mobile-390" || vp.name === "tablet-768") {
        expect(boardBox!.y + boardBox!.height).toBeLessThanOrEqual(vp.height)
        expect(whiteClockBox!.y + whiteClockBox!.height).toBeLessThanOrEqual(vp.height)
        expect(blackClockBox!.y + blackClockBox!.height).toBeLessThanOrEqual(vp.height)
      }

      // Controls tab accessible with no duplicate clocks
      await expect(page.locator('[aria-label$=" clock"]')).toHaveCount(2)
      await page.getByRole("tab", { name: "Controls" }).click()
      await expect(page.getByRole("button", { name: "Undo Last Move" })).toBeVisible()
      await expect(page.locator('[aria-label$=" clock"]')).toHaveCount(2)

      expect(errors).toEqual([])
    } finally {
      await context.close()
    }
  })
}

test("sound mute preference persists and AI pacing can be cancelled by Undo", async ({ page }) => {
  await page.route("**/*lite-single.js", (route) => route.abort())
  await page.route("**/api/chess", (route) =>
    route.fulfill({ json: { move: "e7e5", source: "stockfish" } }),
  )

  await startAi(page)
  const muteBtn = page.getByRole("button", { name: /sound effects/i })
  await expect(muteBtn).toHaveAttribute("aria-pressed", "false")
  await muteBtn.click()
  await expect(muteBtn).toHaveAttribute("aria-pressed", "true")

  await page.reload()
  await page.getByRole("button", { name: "Play vs AI" }).click()
  await expect(page.getByRole("button", { name: /sound effects/i })).toHaveAttribute(
    "aria-pressed",
    "true",
  )

  // Start a move — fallback responds immediately, pacing delay keeps Ami thinking.
  await page.locator('[data-position="e2"]').click()
  await page.locator('[data-position="e4"]').click()
  await expect(page.getByText("Ami is thinking…").first()).toBeVisible()

  // Cancel during the presentation delay with Undo.
  await page.getByRole("tab", { name: "Controls" }).click()
  await page.getByRole("button", { name: "Undo Last Move" }).click()
  await page.waitForTimeout(1300)
  await expect(page.locator('[data-position="e2"] img')).toHaveAttribute("src", "/pieces/wp.png")
  await expect(page.locator('[data-position="e7"] img')).toHaveAttribute("src", "/pieces/bp.png")
})

test("contextual bot commentary updates after AI reply without duplicates", async ({ page }) => {
  await page.route("**/*lite-single.js", (route) => route.abort())
  await page.route("**/api/chess", (route) =>
    route.fulfill({ json: { move: "e7e5", source: "stockfish" } }),
  )

  await startAi(page)
  await expect(page.getByText("Ami", { exact: true })).toBeVisible()
  await expect(page.getByText("You", { exact: true })).toBeVisible()

  // Reveal strength toggle shows configured UCI limit with honest qualification.
  const reveal = page.getByRole("button", { name: /Reveal strength/i })
  await reveal.click()
  const region = page.getByRole("region", { name: "Ami engine strength details" })
  await expect(region).toBeVisible()
  await expect(region).toContainText("UCI Elo 1700")
  await expect(region).toContainText("depth 7")
  await expect(region).toContainText("not an independently measured")
  await page.keyboard.press("Escape")
  await expect(region).toBeHidden()

  await page.getByRole("tab", { name: "Chat with Ami" }).click()
  await page.locator('[data-position="e2"]').click()
  await page.locator('[data-position="e4"]').click()
  await expect(page.getByText(/e5 —/)).toBeVisible({ timeout: 5000 })
  await expect(page.getByText(/e5 —/)).toHaveCount(1)
})

test("game result stays centred with every action reachable after rotation", async ({ browser }) => {
  const page = await browser.newPage({ viewport: {width: 390, height: 780}, isMobile: true, hasTouch: true })
  try {
    const replies = ["e7e5", "d8h4"]
    await page.route("**/*lite-single.js", route => route.abort())
    await page.route("**/api/chess", route => route.fulfill({json: {move: replies.shift()}}))
    await startAi(page)
    for (const square of ["f2", "f3", "g2", "g4"]) {
      if (square === "g2") await expect(page.locator('[data-position="e5"] img')).toBeVisible()
      await page.locator('[data-position="' + square + '"]').tap()
    }
    const dialog = page.getByRole("dialog", { name: "Game Over" })
    await expect(dialog).toContainText("Black wins by checkmate")
    for (const [width, height] of [[390,780], [360,720], [320,568], [780,360], [1280,900]]) {
      await page.setViewportSize({width, height})
      await expect.poll(async () => {
        const rect = await dialog.boundingBox()
        return rect && Math.abs(rect.x * 2 + rect.width - width)
      }).toBeLessThan(2)
      for (const name of ["Dismiss game result", "Review Game", "Play Again", "Home"]) {
        await expect(dialog.getByRole("button", {name})).toBeInViewport({ratio: 1})
      }
    }
    await dialog.getByRole("button", {name: "Play Again"}).tap()
    await expect(dialog).toBeHidden()
    await expect(page.locator('[data-position="f2"] img')).toBeVisible()
  } finally {
    await page.close()
  }
})

test("Ami's strength panel stays over the board on narrow phones", async ({ page }) => {
  await page.setViewportSize({width: 360, height: 720})
  await startAi(page)
  for (const flipped of [false, true]) {
    if (flipped) {
      await page.getByRole("tab", {name: "Controls"}).click()
      await page.getByRole("button", {name: "Flip Board"}).click()
    }
    await page.getByRole("button", {name: /Reveal strength/}).click()
    await expect(page.getByRole("region", {name: "Ami engine strength details"})).toBeInViewport({ratio: 1})
    await page.getByRole("button", {name: "Close strength details"}).click()
  }
})
