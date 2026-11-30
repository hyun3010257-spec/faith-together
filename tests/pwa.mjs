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
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: /개인 연습 모드/ }).click()
  await page.getByRole('button', { name: /^기도 함께/ }).click()
  await page.locator('.question h2').waitFor({ state: 'visible' })
  console.log('PASS · installed service worker, manifest icons, nested Pages path, mobile viewport, offline reload and question draw.')
} finally {
  await browser?.close()
  server.close()
}

