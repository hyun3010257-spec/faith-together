import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'

const dist = resolve('dist')
const base = '/faith-together/'
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json' }
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname
  const file = resolve(dist, pathname.slice(base.length) || 'index.html')
  if (!pathname.startsWith(base) || !file.startsWith(dist + sep)) return response.writeHead(404).end()
  try {
    const contents = await readFile(file)
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(contents)
  } catch { response.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined, headless: true })
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  const url = `http://127.0.0.1:${server.address().port}${base}`
  await page.goto(url)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const manifest = await (await fetch(url + 'manifest.webmanifest')).json()
  for (const icon of manifest.icons) assert.equal((await fetch(new URL(icon.src, url))).status, 200)
  if (process.env.MOBILE_SCREENSHOT) await page.screenshot({ path: process.env.MOBILE_SCREENSHOT, fullPage: true })
  for (const [width, height] of [[390, 844], [844, 390], [320, 640]]) {
    await page.setViewportSize({ width, height })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `horizontal overflow at ${width}×${height}`)
  }
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: /개인 연습 모드/ }).click()
  await page.getByRole('button', { name: /^기도 함께/ }).click()
  await page.locator('.question h2').waitFor({ state: 'visible' })
  await page.getByRole('button', { name: /홈으로/ }).click()
  await page.getByRole('button', { name: /^미니게임 함께할/ }).click()
  await page.getByLabel('종목').selectOption('gift')
  await page.getByRole('button', { name: '게임 시작', exact: true }).click()
  for (let i = 1; i <= 3; i++) await page.getByRole('button', { name: `${i}번 상자`, exact: true }).click()
  await page.getByRole('heading', { name: '다음 카드 선택자' }).waitFor({ state: 'visible' })
  console.log('PASS · installed service worker, manifest icons, nested Pages path, mobile viewport, offline reload, question draw and local gift game at mobile/small sizes.')
} finally {
  await browser?.close()
  server.close()
}
