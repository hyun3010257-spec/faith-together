import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase, ref, onValue, onChildAdded, onChildChanged,
  onDisconnect, push, remove, runTransaction, set, get, serverTimestamp, update } from 'firebase/database'
import type { DatabaseReference } from 'firebase/database'
import { applyAction, makeRoom, validName, type Action, type Member, type Room } from './game'
import { isRoomCharacter, isRoomPhoto, type RoomCharacter } from './room-profile'
import { applyMiniCommand, type MiniCommand } from './mini-game'
import type { BalanceRound } from './balance-game'
import { firstMeetingGames, type FirstMeetingGame, type FirstMeetingRound } from './first-meeting'
import { type MealChoice, type MealMode, type MealRound } from './meal-roulette'

const env = import.meta.env
const emulator = env.DEV && env.VITE_USE_EMULATORS === 'true'
const options = emulator ? {
  apiKey: 'fake-key', projectId: 'demo-faith-together', appId: '1:123:web:faith',
  databaseURL: 'https://demo-faith-together-default-rtdb.firebaseio.com',
} : {
  apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL, projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
export const configured = Object.values(options).every(Boolean)
let session: ReturnType<typeof initialize> | undefined
function initialize() {
  const app = initializeApp(options)
  const auth = getAuth(app)
  const db = getDatabase(app)
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectDatabaseEmulator(db, '127.0.0.1', 9000)
  }
  return { auth, db }
}
function service() {
  if (!configured) throw new Error('Firebase 설정이 필요해요. 개인 연습은 바로 이용할 수 있어요.')
  return session ??= initialize()
}
let signIn: Promise<string> | undefined
export async function identify() {
  const { auth } = service()
  await auth.authStateReady()
  if (auth.currentUser) return auth.currentUser.uid
  return signIn ??= signInAnonymously(auth).then(login => login.user.uid).finally(() => { signIn = undefined })
}
export const node = (path: string) => ref(service().db, path || undefined)
export const roomRef = (code: string) => node(`rooms/${code}`)
export const codePattern = /^[A-HJ-NP-Z2-9]{6}$/
export const watch = <T,>(path: string, receive: (value: T | null) => void, fail?: (error: Error) => void) =>
  onValue(node(path), snapshot => receive(snapshot.val()), fail)
export { set, remove, serverTimestamp }

export async function createRoom(name: string, nickname: string, character?: RoomCharacter, photo?: string) {
  if (!validName(name) || !validName(nickname)) throw new Error('모임 이름과 닉네임은 1~20자로 입력해 주세요.')
  const uid = await identify()
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (let i = 0; i < 6; i++) {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n % 32]).join('')
    try {
      // The create-only rule is the collision guard. Colliding rooms cannot be read.
      await set(roomRef(code), makeRoom(uid, name.trim(), nickname.trim(), serverTimestamp() as unknown as number, character, photo))
      return { code, uid }
    } catch (error) {
      if (i === 5 || !String(error).toLowerCase().includes('permission_denied')) throw error
    }
  }
  throw new Error('참여 코드를 만들 수 없어요.')
}

export async function requestJoin(code: string, uid: string, name: string, character?: RoomCharacter, photo?: string | null) {
  if (!codePattern.test(code) || !validName(name)) throw new Error('참여 코드와 닉네임을 확인해 주세요.')
  const memberRef = node(`rooms/${code}/members/${uid}`)
  const member = (await get(memberRef)).val() as Member | null
  if (member) {
    if ((character || photo !== undefined) && (await get(node(`rooms/${code}/game/status`))).val() !== 'ended') {
      await saveRoomProfile(code, uid, member, character, photo)
    }
    return
  }
  const request = node(`joins/${code}/${uid}`)
  if (!(await get(request)).exists()) await set(request, { name: name.trim(), at: serverTimestamp(),
    ...(character ? { character } : {}), ...(photo ? { photo } : {}) })
}

export async function saveRoomProfile(code: string, uid: string, member: Member, character?: RoomCharacter, photo?: string | null) {
  const changes: { character?: RoomCharacter; photo?: string | null } = {}
  if (character && character !== member.character) changes.character = character
  if (photo !== undefined && (photo ?? undefined) !== member.photo) changes.photo = photo
  if (Object.keys(changes).length) await update(node(`rooms/${code}/members/${uid}`), changes)
}

export async function changeRoom(code: string, edit: (room: Room) => Room) {
  let cause: unknown
  const result = await runTransaction(roomRef(code), room => {
    cause = undefined
    if (!room) return room
    try { return JSON.parse(JSON.stringify(edit(room as Room))) } catch (error) { cause = error; return undefined }
  }, { applyLocally: false })
  if (cause) throw cause
  if (!result.committed || !result.snapshot.exists()) throw new Error('모임 정보를 갱신할 수 없어요.')
}

export async function changeBalanceRound(code: string, expectedId: string | undefined, next: BalanceRound) {
  const target = node(`rooms/${code}/balance`)
  // Prime the cache for clients whose first action in this room is starting a round.
  await get(target)
  await runTransaction(target, current => (current?.id ?? undefined) === expectedId ? next : undefined,
    { applyLocally: false })
}

export async function changeFirstMeeting(code: string, expectedRevision: number, activity: FirstMeetingGame) {
  const target = node(`rooms/${code}/firstMeeting`)
  await get(target)
  await runTransaction(target, (current: FirstMeetingRound | null) => {
    if ((current?.revision ?? 0) !== expectedRevision) return undefined
    const step = current?.activity === activity ? (current.step + 1) % firstMeetingGames[activity].prompts.length : 0
    return { activity, step, revision: expectedRevision + 1 }
  }, { applyLocally: false })
}

export async function spinMealRoulette(code: string, mode: MealMode, expectedRevision: number, choices: MealChoice[]) {
  const result = choices[Math.floor(Math.random() * choices.length)]
  const candidates = Object.fromEntries(choices.map(id => [id, true]))
  const startedAt = serverTimestamp()
  const target = node(`rooms/${code}/mealRoulette/${mode}`)
  await get(target)
  await runTransaction(target, (current: MealRound | null) =>
    (current?.revision ?? 0) === expectedRevision ? { result, candidates, startedAt, revision: expectedRevision + 1 } : undefined,
  { applyLocally: false })
}

export async function submitAction(code: string, uid: string, action: Action) {
  try {
    await set(node(`actions/${code}/${uid}`), action)
  } catch (error) {
    if ((action.type === 'pick' || action.type === 'roll') && /permission.denied/i.test(String(error))) {
      const revision = await get(node(`rooms/${code}/game/rev`))
      if (revision.val() > action.rev) return
    }
    throw error
  }
}

export function hostInbox(code: string, host: string, report: (error: unknown) => void, serverNow: () => number) {
  function inbox<T>(path: string, process: (uid: string, item: T) => Promise<void>) {
    const target = node(path)
    const active = new Map<string, Promise<void>>()
    const receive = (item: { key: string | null; val(): T; ref: DatabaseReference }) => {
      if (!item.key) return
      const uid = item.key
      const value = item.val()
      const prior = active.get(uid) || Promise.resolve()
      const next = prior.then(async () => {
        try { await process(uid, value) } catch (error) { report(error) }
        try {
          await runTransaction(item.ref, current => JSON.stringify(current) === JSON.stringify(value) ? null : undefined)
        } catch (error) { report(error) }
      })
      active.set(uid, next)
      void next.finally(() => { if (active.get(uid) === next) active.delete(uid) })
    }
    const added = onChildAdded(target, receive, report)
    const changed = onChildChanged(target, receive, report)
    return () => { added(); changed() }
  }
  const stopJoin = inbox<{ name: string; at: number; character?: unknown; photo?: unknown }>(`joins/${code}`, (uid, request) => changeRoom(code, room => {
    if (room.host !== host || room.game.status === 'ended' || room.settings.locked ||
        room.banned?.[uid] || room.members[uid] || Object.keys(room.members).length >= room.settings.limit ||
        !validName(request.name)) return room
    const character = isRoomCharacter(request.character) ? request.character : undefined
    const photo = isRoomPhoto(request.photo) ? request.photo : undefined
    return { ...room, members: { ...room.members, [uid]: { name: request.name, joinedAt: request.at,
      ...(character ? { character } : {}), ...(photo ? { photo } : {}) } },
      admitted: { ...room.admitted, [uid]: true } }
  }))
  const stopActions = inbox<Action>(`actions/${code}`, async (uid, action) => {
    const seed = Math.random()
    const [present, willing] = action.type === 'spin' || action.type === 'invite'
      ? await Promise.all([get(node(`presence/${code}`)), get(node(`queue/${code}`))]).then(
          ([online, queued]) => [Object.keys(online.val() || {}), Object.keys(queued.val() || {})] as const)
      : []
    const at = serverNow()
    return changeRoom(code, room => room.game.rev === action.rev ? applyAction(room, uid, action, seed, present, at, willing) : room)
  })
  const stopMini = inbox<MiniCommand>(`miniRequests/${code}`, async (uid, action) => {
    const seed = Math.random()
    const at = serverNow()
    const present = action.kind === 'start' || action.kind === 'drop' ? Object.keys((await get(node(`presence/${code}`))).val() || {}) : undefined
    await changeRoom(code, room => applyMiniCommand(room, uid, action, at, seed, present))
  })
  return () => { stopJoin(); stopActions(); stopMini() }
}

export function trackPresence(code: string, uid: string, receive: (connected: boolean) => void, fail: (error: unknown) => void) {
  let connection: DatabaseReference | undefined
  let generation = 0
  let stopped = false
  const stop = watch<boolean>('.info/connected', online => {
    receive(Boolean(online))
    const attempt = ++generation
    if (!online) { connection = undefined; return }
    const current = push(node(`presence/${code}/${uid}`))
    connection = current
    void onDisconnect(current).remove().then(() => {
      if (stopped || attempt !== generation) return
      return set(current, serverTimestamp())
    }).catch(error => { if (!stopped && attempt === generation) fail(error) })
  })
  return () => {
    stopped = true
    stop()
    if (connection) void remove(connection).catch(() => undefined)
  }
}

export async function eraseRoom(code: string, room: Room) {
  if (!room.settings.locked || room.game.status !== 'ended') throw new Error('먼저 모임을 종료해 주세요.')
  const paths = ['rooms', 'joins', 'actions', 'miniRequests', 'presence', 'reactions', 'queue', 'ready', 'balanceVotes']
  await update(node(''), Object.fromEntries(paths.map(path => [`${path}/${code}`, null])))
}
