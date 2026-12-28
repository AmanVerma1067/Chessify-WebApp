import { test, expect, type Page } from "@playwright/test"

async function start(page: Page) {
  await page.goto("/")
  await page.getByRole("button", {name: "Play vs AI"}).click()
}
async function play(page: Page, from: string, to: string) {
  await page.locator('[data-position="'+from+'"]').click()
  await page.locator('[data-position="'+to+'"]').click()
}
test("production WASM loads, plays two legal moves and supports repeated undo", async ({page}) => {
  const requests: string[] = []
  page.on("request", req => requests.push(req.url()))
  const wasm = page.waitForResponse(r => r.url().endsWith(".wasm"))
  await start(page)
  expect((await wasm).headers()["content-type"]).toContain("application/wasm")
  await play(page,"e2","e4")
  await expect(page.getByText("e4",{exact:true})).toBeVisible()
  await expect(page.locator(".font-mono.bg-cyan-900")).not.toHaveText("e4")
  await play(page,"g1","f3")
  await expect(page.getByText("Nf3",{exact:true})).toBeVisible()
  await expect(page.locator(".font-mono.bg-cyan-900")).not.toHaveText("Nf3")
  expect(requests.filter(url=>url.endsWith(".wasm"))).toHaveLength(1)
  expect(requests.some(url=>url.includes("/api/chess"))).toBe(false)
  await page.getByRole("tab",{name:"Controls"}).click()
  const undo = page.getByRole("button",{name:"Undo Last Move"})
  await undo.click()
  await undo.click()
  await expect(undo).toBeDisabled()
  await expect(page.locator('[data-position="e2"] img')).toBeVisible()
})
test("worker error and offline Flask show retry, without random moves", async ({page}) => {
  await page.route("**/*.wasm", route=>route.abort())
  await page.route("**/api/chess", route=>route.fulfill({status:503,json:{error:"offline"}}))
  await start(page)
  await play(page,"e2","e4")
  const retry = page.getByRole("button",{name:"Retry"})
  await expect(retry).toBeVisible({timeout:16000})
  await page.unroute("**/*.wasm")
  await retry.click()
  await expect(page.locator(".font-mono.bg-cyan-900")).not.toHaveText("e4")
  await expect(retry).toBeHidden()
})
