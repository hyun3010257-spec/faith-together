import test from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase, get, goOffline, onValue, ref, serverTimestamp, set } from 'firebase/database'
import { chromium } from 'playwright-core'

const projectId = 'demo-faith-together'
const initial = { apiKey: 'fake-key', projectId, appId: '1:123:web:faith-capacity',
  databaseURL: 'https://demo-faith-together-default-rtdb.firebaseio.com' }
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined, headless: true })
const apps = []
const stops = []
const databases = []
const deadline = Date.now() + 60000
async function until(check) {
  while (Date.now() < deadline) {
    if (await check()) return
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw new Error('The emulator did not finish processing the room load in time.')
}
test('room capacity and question fan-out', { timeout: 65000 }, async () => {
  try {
    const host = await browser.newPage()
    await host.goto(process.env.BROWSER_TEST_URL || 'http://127.0.0.1:5173/')
    const create = host.getByRole('button', { name: '모임방 만들기', exact: true })
    await create.click()
    await host.getByLabel('모임 이름').fill('정원 검증')
    await host.getByLabel('닉네임').fill('진행자')
    await create.click()
    const code = await host.locator('.code').textContent()
    const attempted = 61
    const clients = await Promise.all(Array.from({ length: attempted }, async (_, n) => {
      const app = initializeApp(initial, `load-${n}`)
      apps.push(app)
      const auth = getAuth(app)
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
      const db = getDatabase(app)
      databases.push(db)
      connectDatabaseEmulator(db, '127.0.0.1', 9000)
      const uid = (await signInAnonymously(auth)).user.uid
      return { db, uid, pending: ref(db, `joins/${code}/${uid}`), member: ref(db, `rooms/${code}/members/${uid}`) }
    }))
    let cleared = 0
    await Promise.all(clients.map(async (client, n) => {
      await set(client.pending, { name: `참여자 ${n + 1}`, at: serverTimestamp() })
      stops.push(onValue(client.pending, snapshot => {
        if (!snapshot.exists() && !client.finished) { client.finished = true; cleared++ }
      }))
    }))
    await until(() => cleared === attempted)
    const counts = await Promise.all(clients.map(async client => (await get(client.member)).exists()))
    assert.equal(counts.filter(Boolean).length, 59)
    assert.equal(counts.filter(val => !val).length, 2)
    const joined = clients.filter((_, index) => counts[index])
    const questions = Array(joined.length).fill('')
    for (const [i, client] of joined.entries()) {
      stops.push(onValue(ref(client.db, `rooms/${code}/game/question/id`), snap => { questions[i] = snap.val() || '' }))
    }
    await host.getByRole('button', { name: '모임 시작', exact: true }).click()
    await host.getByRole('button', { name: /^감사 은혜/ }).click()
    await until(() => questions.every(Boolean))
    assert.equal(new Set(questions).size, 1)
    console.log('PASS · emulator: 61 simultaneous join requests, 60 total admitted including host, 2 rejected, identical question ID delivered to 59 clients.')
  } finally {
    for (const stop of stops) stop()
    databases.forEach(goOffline)
    await browser.close()
    await Promise.all(apps.map(deleteApp))
  }
})
