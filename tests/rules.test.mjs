import { after, before, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { get, ref, serverTimestamp, set, update } from 'firebase/database'

let project
const code = 'ABCDEF'
const room = `rooms/${code}`
const action = `actions/${code}`
const join = `joins/${code}`
const path = (uid, target) => ref(uid ? project.authenticatedContext(uid).database() : project.unauthenticatedContext().database(), target || undefined)
const lobby = host => ({
  host, name: '모임', createdAt: 1,
  members: { [host]: { name: '진행자', joinedAt: 1 } },
  game: { rev: 0, status: 'lobby', paused: false, current: '', round: 0, shared: 0, remaining: 2 },
  settings: { limit: 60, passes: 2, locked: false, mode: 'entry', level: 'all', cards: { grateful: true }, events: true, every: 5, durations: { pick: 30 } }
})
before(async () => {
  project = await initializeTestEnvironment({ projectId: 'demo-faith-together',
    database: { host: '127.0.0.1', port: 9000, rules: readFileSync('database.rules.json', 'utf8') } })
})
after(async () => { await project?.cleanup() })
test('rules enforce room isolation, host ownership, turn requests, credit limits and rate limiting', async () => {
  await project.clearDatabase()
  await assertFails(set(path(null, room), lobby('host')))
  await assertFails(set(path('intruder', room), lobby('host')))
  await assertSucceeds(set(path('host', room), lobby('host')))
  await assertFails(get(path('guest', room)))
  await assertFails(get(path(null, room)))
  await assertFails(get(path('host', 'rooms')))
  await assertFails(set(path('host', room), { ...lobby('host'), createdAt: 2 }))
  await assertFails(set(path('outsider', `${join}/guest`), { name: '도용', at: serverTimestamp() }))
  await assertFails(set(path('guest', `${join}/guest`), { name: ' '.repeat(21), at: serverTimestamp() }))
  await assertFails(set(path('guest', `${join}/guest`), { name: ' 게스트 ', at: serverTimestamp() }))
  await assertFails(set(path('guest', `${join}/guest`), { name: '게스트', at: serverTimestamp(), character: 'invalid' }))
  await assertSucceeds(set(path('guest', `${join}/guest`), { name: '게스트', at: serverTimestamp(), character: 'gospel' }))
  await assertFails(get(path('outside', `${join}/guest`)))
  await assertSucceeds(update(path('host', room), { 'members/guest': { name: '게스트', joinedAt: 2 },
    'members/second': { name: '둘째', joinedAt: 3 }, 'game/current': 'guest', 'game/status': 'playing', 'game/rev': 1 }))
  await assertSucceeds(get(path('guest', room)))
  const meal = `${room}/mealRoulette`
  const suggestion = `${meal}/suggestions/custom-cGl6emE`
  await assertFails(set(path('outside', suggestion), '피자'))
  await assertFails(set(path('guest', suggestion), ' '.repeat(3)))
  await assertSucceeds(set(path('guest', suggestion), '피자'))
  await assertFails(set(path('second', suggestion), '초밥'))
  await assertFails(set(path('second', suggestion), null))
  await assertFails(set(path('outside', `${meal}/location`), '교회'))
  await assertFails(set(path('guest', `${meal}/location`), ' '.repeat(3)))
  await assertSucceeds(set(path('guest', `${meal}/location`), '교회 1층'))
  await assertSucceeds(set(path('second', `${meal}/location`), null))
  const mealRound = { candidates: { gimbap: true, 'custom-cGl6emE': true }, result: 'custom-cGl6emE', revision: 1, startedAt: serverTimestamp() }
  await assertFails(set(path('outside', `${meal}/menu`), mealRound))
  await assertFails(set(path('guest', `${meal}/menu`), { ...mealRound, result: 'cafe' }))
  await assertSucceeds(set(path('guest', `${meal}/menu`), mealRound))
  await assertFails(set(path('second', `${meal}/menu`), { ...mealRound, revision: 2 }))
  await assertFails(set(path('outside', `${meal}/date`), '2027-01-17'))
  await assertFails(set(path('guest', `${meal}/date`), '2027-99-99'))
  await assertSucceeds(set(path('guest', `${meal}/date`), '2027-01-17'))
  const firstMeeting = `${room}/firstMeeting`
  await assertFails(set(path('outside', firstMeeting), { activity: 'intro', step: 0, revision: 1 }))
  await assertFails(set(path('guest', firstMeeting), { activity: 'bingo', step: 3, revision: 1 }))
  await assertSucceeds(set(path('guest', firstMeeting), { activity: 'intro', step: 0, revision: 1 }))
  await assertFails(set(path('second', firstMeeting), { activity: 'intro', step: 1, revision: 1 }))
  await assertSucceeds(set(path('second', firstMeeting), { activity: 'intro', step: 1, revision: 2 }))
  const guestName = `${room}/members/guest/name`
  await assertFails(set(path('outside', guestName), '도용'))
  await assertFails(set(path('second', guestName), '도용'))
  await assertFails(set(path('guest', guestName), ' '))
  await assertFails(set(path('guest', guestName), '가'.repeat(21)))
  await assertFails(set(path('guest', guestName), null))
  await assertFails(set(path('guest', `${room}/members/guest/joinedAt`), 4))
  await assertSucceeds(set(path('guest', guestName), '새 닉네임'))
  const guestCharacter = `${room}/members/guest/character`
  await assertFails(set(path('second', guestCharacter), 'word'))
  await assertFails(set(path('guest', guestCharacter), 'invalid'))
  await assertSucceeds(set(path('guest', guestCharacter), 'grow'))
  const guestPhoto = `${room}/members/guest/photo`
  const photo = 'data:image/jpeg;base64,/9j/AA=='
  await assertFails(set(path('second', guestPhoto), photo))
  await assertFails(set(path('guest', guestPhoto), 'https://example.org/photo.jpg'))
  await assertSucceeds(set(path('guest', guestPhoto), photo))
  await assertFails(get(path('outside', guestPhoto)))
  await assertSucceeds(set(path('guest', guestPhoto), null))
  await assertFails(set(path('guest', `${room}/game/remaining`), 5))
  await assertFails(set(path('guest', `${room}/weeklyPractice`), '이번 주 함께 기도하기'))
  await assertSucceeds(set(path('host', `${room}/weeklyPractice`), '이번 주 함께 기도하기'))
  await assertFails(set(path('guest', `${room}/host`), 'guest'))
  await assertFails(set(path('guest', `${room}/members/outsider`), { name: '외부인', joinedAt: 3 }))
  await assertFails(set(path('second', `${action}/second`), { type: 'pick', card: 'grateful', rev: 1 }))
  await assertFails(set(path('second', `${action}/guest`), { type: 'pick', card: 'grateful', rev: 1 }))
  await assertFails(set(path('guest', `${action}/guest`), { type: 'pick', card: 'grateful', rev: 0 }))
  await assertFails(set(path('guest', `${action}/guest`), { type: 'pick', card: 'grateful', rev: 1, remaining: 5 }))
  await assertSucceeds(set(path('guest', `${action}/guest`), { type: 'pick', card: 'grateful', rev: 1 }))
  await assertFails(set(path('guest', `${action}/guest`), { type: 'pass', rev: 1 }))
  await assertSucceeds(update(path('host', room), { 'game/question': { id: 'grateful-1' }, 'game/remaining': 0, 'game/rev': 2 }))
  await assertFails(set(path('guest', `${action}/guest`), { type: 'replace', rev: 2 }))
  await assertSucceeds(set(path('guest', `${action}/guest`), { type: 'pass', rev: 2 }))
  await assertSucceeds(set(path('guest', `reactions/${code}/guest`), { kind: 2, at: serverTimestamp() }))
  await assertFails(set(path('guest', `reactions/${code}/guest`), { kind: 4, at: serverTimestamp() }))
  const customReaction = `reactions/${code}/second`
  await assertFails(set(path('second', customReaction), { kind: 6, at: serverTimestamp() }))
  await assertFails(set(path('second', customReaction), { kind: 1, at: serverTimestamp(), text: '감사해요' }))
  await assertFails(set(path('guest', customReaction), { kind: 6, at: serverTimestamp(), text: '감사해요' }))
  await assertSucceeds(set(path('second', customReaction), { kind: 6, at: serverTimestamp(), text: '나눠줘서 고마워요' }))
  await assertFails(set(path('guest', `presence/${code}/second/tab`), serverTimestamp()))
  await assertSucceeds(update(path('host', room), {
    'settings/mode': 'open', 'game/current': '', 'game/question': null, 'game/rev': 3,
  }))
  await assertFails(set(path('outside', `${action}/outside`), { type: 'pick', card: 'open', rev: 3 }))
  const secret = `${room}/partnerUnlocked`
  await assertFails(set(path('outside', secret), true))
  await assertFails(set(path('second', secret), { partnerUnlocked: true }))
  await assertFails(set(path('second', `${action}/second`), { type: 'pick', card: 'partner', rev: 3 }))
  await assertSucceeds(set(path('second', secret), true))
  await assertSucceeds(get(path('guest', secret)))
  await assertFails(set(path('second', secret), null))
  await assertFails(set(path('second', `${action}/second`), { type: 'pass', rev: 3 }))
  await assertSucceeds(set(path('second', `${action}/second`), { type: 'pick', card: 'partner', rev: 3 }))
  await assertSucceeds(update(path('host', room), {
    'game/current': 'second', 'game/question': { id: 'open-1' }, 'game/remaining': 2, 'game/rev': 4,
  }))
  await assertFails(set(path('guest', `${action}/guest`), { type: 'replace', rev: 4 }))
  await assertSucceeds(set(path('second', `${action}/second`), { type: 'replace', rev: 4 }))

  await assertSucceeds(update(path('host', room), {
    'game/current': 'second', 'game/question': { id: 'board-1-1' }, 'game/rev': 5,
  }))
  await assertFails(set(path('guest', `${action}/guest`), { type: 'invite', next: 'host', rev: 5 }))
  await assertFails(set(path('second', `${action}/second`), { type: 'invite', next: 'second', rev: 5 }))
  await assertFails(set(path('second', `${action}/second`), { type: 'invite', next: 'outsider', rev: 5 }))
  await assertFails(set(path('second', `${room}/game/invited`), ['host']))
  await assertSucceeds(set(path('second', `${action}/second`), { type: 'invite', next: 'host', rev: 5 }))
  await assertSucceeds(set(path('host', `${action}/second`), null))
  const balanceId = '00000000-0000-4000-8000-000000000220'
  const votePath = `balanceVotes/${code}/${balanceId}`
  const balance = { id: balanceId, questionId: 'mountain-sea', used: { 'mountain-sea': true }, open: true, voters: { host: true, guest: true } }
  await assertFails(set(path('outside', `${room}/balance`), { ...balance, voters: { outside: true } }))
  await assertSucceeds(set(path('guest', `${room}/balance`), balance))
  await assertFails(set(path('second', `${room}/balance`), { ...balance, id: '00000000-0000-4000-8000-000000000221', voters: { second: true } }))
  await assertFails(set(path('outside', `${votePath}/outside`), 'a'))
  await assertFails(get(path('outside', votePath)))
  await assertFails(set(path('guest', `${votePath}/second`), 'a'))
  await assertFails(set(path('guest', `${votePath}/guest`), 'invalid'))
  await assertSucceeds(set(path('guest', `${votePath}/guest`), 'a'))
  await assertFails(set(path('guest', `${votePath}/guest`), 'b'))
  await assertFails(set(path('second', `${votePath}/second`), 'b'))
  await assertSucceeds(get(path('second', votePath)))
  await assertSucceeds(set(path('host', `${room}/balance/open`), false))
  await assertFails(set(path('second', `${votePath}/second`), 'b'))

  const miniPath = `miniRequests/${code}`
  const stamp = '00000000-0000-4000-8000-000000000000'
  const startMini = { kind: 'start', stamp, game: 'dice', purpose: 'order', exclude: false, revision: 5 }
  await assertFails(set(path('guest', `${miniPath}/guest`), { ...startMini, revision: 4 }))
  await assertSucceeds(update(path('host', room), { 'game/current': '', 'game/question': null, 'game/rev': 5 }))
  await assertFails(set(path('outside', `${miniPath}/outside`), startMini))
  await assertFails(set(path('second', `${miniPath}/guest`), startMini))
  await assertFails(set(path('guest', `${room}/mini/order`), ['guest']))
  await assertSucceeds(set(path('guest', `${miniPath}/guest`), startMini))
  await assertFails(set(path('guest', `${miniPath}/guest`), startMini))
  await assertSucceeds(set(path('host', `${room}/mini`), {
    id: stamp, owner: 'guest', kind: 'dice', purpose: 'order', members: { host: '진행자', guest: '참여자' },
    roster: ['host', 'guest'], phase: 'collecting', startsAt: 1, revealAt: 0, wave: 0,
  }))
  await assertFails(set(path('second', `${miniPath}/second`), { kind: 'roll', stamp, id: stamp, wave: 0 }))
  await assertFails(set(path('second', `${action}/second`), { type: 'pick', card: 'grateful', rev: 5 }))
  await assertSucceeds(set(path('host', `${miniPath}/guest`), null))
  await assertSucceeds(set(path('guest', `${miniPath}/guest`), { kind: 'roll', stamp, id: stamp, wave: 0 }))
  await assertFails(set(path('guest', room), null))
  await assertSucceeds(update(path('host', ''), {
    [room]: null, [join]: null, [action]: null, [miniPath]: null, [`reactions/${code}`]: null,
  }))
  await assertFails(get(path('guest', room)))
})
