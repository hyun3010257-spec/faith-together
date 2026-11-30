import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'

const base = process.env.BROWSER_TEST_URL || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined, headless: true })
const contexts = []
const errors = []
async function makePage(mobile = false) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {})
  contexts.push(context)
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', error => errors.push(error.message))
  if (process.env.BROWSER_TRACE === 'true') page.on('console', message => console.log('browser:', message.type(), message.text()))
  return page
}
const button = (page, title) => page.getByRole('button', { name: title, exact: true })
const visible = locator => locator.waitFor({ state: 'visible' })
const question = page => page.locator('.question h2')
const sameQuestion = async (pages, previous) => {
  await Promise.all(pages.map(page => page.waitForFunction(old => {
    const text = document.querySelector('.question h2')?.textContent
    return Boolean(text && text !== old)
  }, previous ?? null)))
  const texts = await Promise.all(pages.map(page => question(page).textContent()))
  assert.equal(new Set(texts).size, 1)
  return texts[0]
}

try {
  const host = await makePage()
  await host.goto(base)
  if (process.env.HOME_SCREENSHOT) await host.screenshot({ path: process.env.HOME_SCREENSHOT, fullPage: true })
  await button(host, '모임방 만들기').click()
  await host.getByLabel('모임 이름').fill('브라우저 통합 테스트')
  await host.getByLabel('닉네임').fill('진행자')
  await button(host, '모임방 만들기').click()
  await visible(host.getByRole('heading', { name: '대기실' }))
  const invitation = await host.getByLabel('참여 링크').inputValue()
  const code = new URL(invitation).searchParams.get('room')
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/)
  const qr = host.getByRole('img', { name: /모임 QR/ })
  await visible(qr)
  const qrData = await qr.getAttribute('src')
  const png = PNG.sync.read(Buffer.from(qrData.split(',')[1], 'base64'))
  const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height)
  assert.equal(decoded?.data, invitation)
  const guest = await makePage(true)
  const other = await makePage(true)
  async function join(page, url, name, manual) {
    await page.goto(url)
    if (manual) {
      await button(page, '모임방 참여하기').click()
      await page.getByLabel('참여 코드').fill(code)
    } else assert.equal(await page.getByLabel('참여 코드').inputValue(), code)
    await page.getByLabel('닉네임').fill(name)
    await button(page, '입장하기').click()
    await visible(page.getByRole('heading', { name: '대기실' }))
    await button(page, '준비 완료').click()
  }
  await Promise.all([join(guest, decoded.data, '하늘', false), join(other, base, '바다', true)])
  await visible(host.getByText('2명 준비', { exact: true }))
  await host.getByText('진행자 도구', { exact: true }).click()
  await host.getByLabel('참여 순서').selectOption('entry')
  await host.getByText('진행자 도구', { exact: true }).click()
  await button(host, '모임 시작').click()
  await visible(host.getByRole('heading', { name: '나누고 싶은 카드 한 장을 골라요' }))
  await host.getByRole('button', { name: /^감사 은혜/ }).click()
  const first = await sameQuestion([host, guest, other])
  assert.equal(await button(guest, '질문 변경').count(), 0)
  await button(host, 'PASS').click()
  await Promise.race([visible(guest.getByText('내 차례', { exact: true })), visible(other.getByText('내 차례', { exact: true }))])
  const active = await guest.getByText('내 차례', { exact: true }).isVisible() ? guest : other
  const observer = active === guest ? other : guest
  assert.equal(await observer.getByRole('button', { name: /^감사 은혜/ }).count(), 0)
  await active.getByRole('button', { name: /^감사 은혜/ }).click({ clickCount: 2 })
  const second = await sameQuestion([host, guest, other], first)
  await visible(active.getByText('질문 변경권 2회'))
  await button(active, '질문 변경').click({ clickCount: 2 })
  const third = await sameQuestion([host, guest, other], second)
  await visible(active.getByText('질문 변경권 1회'))
  await button(active, '질문 변경').click()
  const fourth = await sameQuestion([host, guest, other], third)
  assert.equal(new Set([first, second, third, fourth]).size, 4)
  await visible(active.getByText('질문 변경권 0회'))
  assert.ok(await button(active, '질문 변경').isDisabled())
  await observer.reload()
  assert.equal(await question(observer).textContent(), fourth)
  await observer.context().setOffline(true)
  await observer.evaluate(() => window.dispatchEvent(new Event('offline')))
  await visible(observer.getByText('연결 복구 중', { exact: true }))
  await observer.context().setOffline(false)
  await observer.evaluate(() => window.dispatchEvent(new Event('online')))
  await visible(observer.getByText('실시간 모임', { exact: true }))
  assert.equal(await question(observer).textContent(), fourth)
  await button(observer, '함께 나눌래요').click()
  await host.getByText('진행자 도구', { exact: true }).click()
  await visible(button(host, '확인 완료'))
  await button(host, '확인 완료').click()
  await button(active, '나눔 완료').click()
  await visible(observer.getByText('내 차례', { exact: true }))
  await host.getByLabel('제어할 타이머').selectOption('share')
  await button(host, '시작').click()
  await visible(observer.getByRole('timer'))
  const time = value => value.split(':').map(Number).reduce((minutes, seconds) => minutes * 60 + seconds)
  assert.ok(Math.abs(time(await host.getByRole('timer').textContent()) - time(await observer.getByRole('timer').textContent())) <= 1)
  host.once('dialog', dialog => dialog.accept())
  await button(host, '모임 종료').click()
  await visible(observer.getByRole('heading', { name: '함께해 주셔서 감사해요' }))
  host.once('dialog', dialog => dialog.accept())
  await button(host, '모임방 삭제').click()
  await visible(observer.getByRole('heading', { name: '모임방에 입장할 수 없어요' }))
  assert.deepEqual(errors, [])
  console.log('PASS · 3 browser sessions, QR decoding, typed code, ready, shared question, credits, rapid click, roles, reload, reaction queue, timer, ending and deletion.')
} finally {
  const capture = process.env.FAILURE_SCREENSHOT
  if (capture && contexts[0]?.pages()[0]) await contexts[0].pages()[0].screenshot({ path: capture, fullPage: true }).catch(() => undefined)
  await browser.close()
}

