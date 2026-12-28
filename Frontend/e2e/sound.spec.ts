import { test, expect } from "@playwright/test"

declare global {
  interface Window {
    chessAudioTest: { contexts: AudioContext[]; impacts: number }
  }
}

test("touch audio respects mute, resumes and recovers after a closed context", async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 360, height: 800 } })
  try {
    await page.addInitScript(() => {
      localStorage.setItem("chessify.soundMuted", "true")
      window.chessAudioTest = { contexts: [], impacts: 0 }
      // Keep the real Chromium audio graph and observe source creation.
      window.AudioContext = class extends AudioContext {
        constructor() {
          super()
          window.chessAudioTest.contexts.push(this)
        }

        createBufferSource() {
          window.chessAudioTest.impacts++
          return super.createBufferSource()
        }
      }
    })
    await page.goto("/")
    await page.getByRole("button", { name: "Play vs AI" }).tap()
    const tap = (square: string) => page.locator('[data-position="' + square + '"]').tap()
    await tap("e2")
    expect(await page.evaluate(() => window.chessAudioTest.contexts.length)).toBe(0)
    const toggle = page.getByRole("button", { name: /sound effects/i })
    await toggle.tap()
    const state = () => page.evaluate(() => window.chessAudioTest.contexts.at(-1)?.state)
    await expect.poll(state).toBe("running")
    await page.evaluate(() => window.chessAudioTest.contexts[0].suspend())
    await tap("e2")
    await expect.poll(state).toBe("running")
    await page.evaluate(() => window.chessAudioTest.contexts[0].close())
    await tap("e2")
    await expect.poll(state).toBe("running")
    await tap("e4")
    const impacts = () => page.evaluate(() => window.chessAudioTest.impacts)
    await expect.poll(impacts).toBe(1)
    await toggle.tap()
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator('[data-current-move="true"]')).not.toHaveText("e4")
    expect(await impacts()).toBe(1)
  } finally {
    await page.close()
  }
})
