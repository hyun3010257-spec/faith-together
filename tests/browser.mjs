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

async function holdTitle(page, title, opened, touch = false) {
  await title.scrollIntoViewIfNeeded()
  const box = await title.boundingBox()
  assert.ok(box)
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await opened.waitFor({ state: 'visible', timeout: 7000 })
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
    }
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    try { await opened.waitFor({ state: 'visible', timeout: 7000 }) }
    finally { await page.mouse.up() }
  }
}

async function homeSurprises(host) {
  const title = host.getByRole('heading', { level: 1 }).getByRole('button')
  const verse = host.locator('.egg-verse-pop')
  const burst = host.locator('.egg-burst')
  for (let n = 0; n < 7; n++) await title.click()
  await visible(verse)
  for (let n = 7; n < 15; n++) await title.click()
  await visible(burst)
  assert.equal(await burst.locator('strong').textContent(), '모예? 감사린')
  await burst.waitFor({ state: 'hidden', timeout: 4200 })
  for (let n = 0; n < 15; n++) await title.click()
  await visible(burst)
  await burst.waitFor({ state: 'hidden', timeout: 4200 })
  const partner = host.getByRole('dialog', { name: '동역 카드' })
  await holdTitle(host, title, partner)
  await visible(partner.getByText('SECRET CARD 07'))
  await button(partner, '닫기').click()

  await button(host, '물고기').click()
  const fish = host.getByRole('dialog', { name: '숨겨진 물고기' })
  await visible(fish.getByText('마태복음 4장 19절'))
  await button(fish, '닫기').click()
  for (const step of ['겨자씨', '씨앗', '새싹', '작은 식물', '작은 나무']) await button(host, step).click()
  const seed = host.getByRole('dialog', { name: '겨자씨의 기적' })
  await visible(seed.getByText('마태복음 13장 31~32절'))
  await button(seed, '닫기').click()
  await visible(button(host, '커다란 나무'))
  for (let n = 0; n < 5; n++) await button(host, '홈').click()
  const prayer = host.getByRole('dialog', { name: '잠깐! 기도했나요?' })
  await visible(prayer.getByRole('timer'))
  await prayer.getByRole('status').waitFor({ state: 'visible', timeout: 13000 })
  await button(prayer, '닫기').click()
  for (let n = 0; n < 5; n++) await button(host, 'FAITH TOGETHER 2027').click()
  const letter = host.getByRole('dialog', { name: '개발자의 숨겨진 편지' })
  await visible(letter.getByText('우리, 믿음으로 잇다.', { exact: true }))
  await button(letter, '닫기').click()
}

try {
  const host = await makePage()
  await host.goto(base)
  await homeSurprises(host)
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
  await guest.goto(base)
  const mobileTitle = guest.getByRole('heading', { level: 1 }).getByRole('button')
  for (let n = 0; n < 7; n++) await mobileTitle.tap()
  await visible(guest.locator('.egg-verse-pop'))
  const mobilePreview = guest.getByRole('dialog', { name: '동역 카드' })
  await holdTitle(guest, mobileTitle, mobilePreview, true)
  await button(mobilePreview, '닫기').tap()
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
  const discovery = page => page.getByText('숨겨진 일곱 번째 카드가 발견되었습니다!', { exact: true })
  await holdTitle(guest, guest.getByRole('heading', { level: 1 }).getByRole('button'), discovery(guest), true)
  await Promise.all([host, guest, other].map(page => visible(discovery(page))))
  await host.getByText('진행자 도구', { exact: true }).click()
  await host.getByLabel('참여 순서').selectOption('entry')
  await host.getByText('진행자 도구', { exact: true }).click()
  await button(host, '모임 시작').click()
  await visible(host.getByRole('heading', { name: '나누고 싶은 카드 한 장을 골라요' }))
  await host.getByRole('button', { name: /^감사 은혜/ }).click()
  const first = await sameQuestion([host, guest, other])
  assert.equal(await button(guest, '질문 바꾸기').count(), 0)
  await button(host, '질문 건너뛰기').click()
  await Promise.race([visible(guest.getByText('내 차례', { exact: true })), visible(other.getByText('내 차례', { exact: true }))])
  const active = await guest.getByText('내 차례', { exact: true }).isVisible() ? guest : other
  const observer = active === guest ? other : guest
  assert.ok(await observer.getByRole('button', { name: /^감사 은혜/ }).isDisabled())
  await active.getByRole('button', { name: /^감사 은혜/ }).click({ clickCount: 2 })
  const second = await sameQuestion([host, guest, other], first)
  await visible(active.getByText(/질문 변경권 2회/))
  await button(active, '질문 바꾸기').click({ clickCount: 2 })
  const third = await sameQuestion([host, guest, other], second)
  await visible(active.getByText(/질문 변경권 1회/))
  await button(active, '질문 바꾸기').click()
  const fourth = await sameQuestion([host, guest, other], third)
  assert.equal(new Set([first, second, third, fourth]).size, 4)
  await visible(active.getByText(/질문 변경권 0회/))
  assert.ok(await button(active, '질문 바꾸기').isDisabled())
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
  await button(active, '나눔 완료 및 다음 카드').click()
  await visible(observer.getByText('내 차례', { exact: true }))
  await host.getByLabel('제어할 타이머').selectOption('share')
  await button(host, '시작').click()
  await visible(observer.getByRole('timer'))
  const time = value => value.split(':').map(Number).reduce((minutes, seconds) => minutes * 60 + seconds)
  assert.ok(Math.abs(time(await host.getByRole('timer').textContent()) - time(await observer.getByRole('timer').textContent())) <= 1)
  await host.getByLabel('참여 순서').selectOption('open')
  const openHeadline = page => page.getByRole('heading', { name: '누구나 자유롭게 카드를 선택할 수 있어요!' })
  await Promise.all([host, guest, other].map(page => visible(openHeadline(page))))
  const pickGuest = guest.getByRole('button', { name: /^말씀 마음/ })
  const pickOther = other.getByRole('button', { name: /^축복 서로/ })
  await Promise.all([pickGuest, pickOther].map(card => card.waitFor({ state: 'visible' })))
  await Promise.allSettled([pickGuest.click({ timeout: 3000 }), pickOther.click({ timeout: 3000 })])
  const raced = await sameQuestion([host, guest, other])
  assert.equal(await button(host, '질문 바꾸기').count(), 0)
  const winner = await button(guest, '질문 바꾸기').count() ? guest : other
  const follower = winner === guest ? other : guest
  assert.equal(await button(follower, '질문 바꾸기').count(), 0)
  await button(winner, '질문 바꾸기').click()
  const changed = await sameQuestion([host, guest, other], raced)
  await button(winner, '나눔 완료 및 다음 카드').click()
  await Promise.all([host, guest, other].map(page => visible(openHeadline(page))))
  await follower.getByRole('button', { name: /^동역 카드 함께/ }).click()
  const following = await sameQuestion([host, guest, other])
  assert.equal(new Set([first, second, third, fourth, raced, changed, following]).size, 7)
  await visible(follower.getByText(/질문 변경권 2회/))
  await follower.context().setOffline(true)
  await follower.evaluate(() => window.dispatchEvent(new Event('offline')))
  await openHeadline(winner).waitFor({ state: 'visible', timeout: 55000 })
  await visible(openHeadline(host))
  await winner.getByRole('button', { name: /^기도 함께/ }).click()
  await sameQuestion([host, winner])
  await button(winner, '질문 건너뛰기').click()
  await visible(openHeadline(host))
  await follower.context().setOffline(false)
  await follower.evaluate(() => window.dispatchEvent(new Event('online')))
  await visible(openHeadline(follower))
  host.once('dialog', dialog => dialog.accept())
  await button(host, '모임 종료').click()
  await visible(observer.getByRole('heading', { name: '함께해 주셔서 감사해요' }))
  host.once('dialog', dialog => dialog.accept())
  await button(host, '모임방 삭제').click()
  await visible(observer.getByRole('heading', { name: '모임방에 입장할 수 없어요' }))
  assert.deepEqual(errors, [])
  console.log('PASS · 3 browser sessions, QR decoding, typed code, ready, shared question, credits, rapid click, roles, reload, six Easter eggs, touch hold, shared secret-card unlock and selection, reaction queue, timer, simultaneous open picks, automatic disconnect recovery, ending and deletion.')
} finally {
  const capture = process.env.FAILURE_SCREENSHOT
  if (capture && contexts[0]?.pages()[0]) await contexts[0].pages()[0].screenshot({ path: capture, fullPage: true }).catch(() => undefined)
  await browser.close()
}

