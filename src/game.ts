import { miniBusy, removeMiniPlayer, type Mini } from './mini-game.ts'
import { boardById, boardCells, speakerCount, revealMs, type BoardRoll } from './sharing-board.ts'
import type { BalanceRound } from './balance-game.ts'
import type { RoomCharacter } from './room-profile.ts'
import type { FirstMeetingRound } from './first-meeting.ts'
import type { MealPlan } from './meal-roulette.ts'
import records from './questions.json' with { type: 'json' }
import partnerRecords from './partner-questions.json' with { type: 'json' }

export const cards = {
  grateful: ['감사', '은혜의 순간을 발견해요'],
  word: ['말씀', '마음에 남은 말씀을 나눠요'],
  blessing: ['축복', '서로에게 힘을 전해요'],
  prayer: ['기도', '함께 마음을 모아요'],
  open: ['자유 질문', '서로의 믿음을 알아가요'],
  practice: ['실천', '믿음을 삶으로 이어가요'],
  partner: ['동역 카드', '함께 믿음을 세워가요'],
} as const
export type Card = keyof typeof cards
export const cardIds = (Object.keys(cards) as Card[]).filter(card => card !== 'partner')
export const levels = { light: '가벼운 질문', normal: '일반 질문', deep: '깊은 질문' }
export type Level = keyof typeof levels
export type Question = { id: string; card: Card; text: string; level: Level; active: boolean; special: boolean; source: 'default' | 'custom' }
export const defaults = records as Question[]
export const partnerQuestions = partnerRecords as Question[]
export const modes = { open: '자유 참여 모드', entry: '순서 진행 모드', random: '랜덤 진행 모드' }
export const timerTypes = { pick: '주사위 선택', share: '개인 나눔', extra: '추가 나눔', event: '이전 나눔' }
export type TimerType = keyof typeof timerTypes
export const reactions = ['아멘', '공감해요', '기도할게요', '감사해요', '축복해요', '함께 나눌래요'] as const
export type Member = { name: string; joinedAt: number; character?: RoomCharacter; photo?: string }
export type Settings = {
  limit: number; locked: boolean; mode: keyof typeof modes | 'host' | 'player'; passes: number; level: Level | 'all';
  cards: Record<Exclude<Card, 'partner'>, boolean> & Partial<Record<'partner', boolean>>; events: boolean; every: number; durations: Record<TimerType, number>;
}
export type Game = {
  rev: number; status: 'lobby' | 'playing' | 'ended'; paused: boolean;
  current: string; order?: string[]; planned?: string[]; plannedOrder?: string[]; plannedDone?: Record<string, 'done' | 'pass'>; round: number; remaining: number; shared: number;
  roll?: BoardRoll; invited?: string[]; nominated?: Record<string, true>; spoken?: Record<string, true>; skipped?: Record<string, true>; reflectionUntil?: number;
  question?: Question; event?: Question; awaiting?: boolean | null; used?: Record<string, true>; usedCards?: Partial<Record<Card, true>>;
}
export type Timer = { kind: TimerType; end: number; left: number; resume?: boolean }
export type Room = {
  balance?: BalanceRound
  firstMeeting?: FirstMeetingRound
  mealRoulette?: MealPlan
  weeklyPractice?: string
  host: string; name: string; partnerUnlocked?: true; createdAt: number; settings: Settings; game: Game; timer?: Timer;
  mini?: Mini; miniApplied?: string; rouletteUsed?: string[];
  members: Record<string, Member>; admitted?: Record<string, true>; banned?: Record<string, true>;
  questions?: Record<string, Question | { id: string; removed: true }>;
}
export type Action = { type: 'pick' | 'roll' | 'spin' | 'invite' | 'replace' | 'pass' | 'done'; rev: number; card?: Card; next?: string }
export const initialSettings: Settings = {
  limit: 60, locked: false, mode: 'open', passes: 2, level: 'all',
  cards: { grateful: true, word: true, blessing: true, prayer: true, open: true, practice: true },
  events: false, every: 5, durations: { pick: 30, share: 120, extra: 60, event: 300 },
}
export const validName = (value: string) => value.trim().length > 0 && value.trim().length <= 20 && !/[\u0000-\u001f\u007f]/.test(value)
export const roomCards = (room: Room) => room.partnerUnlocked ? [...cardIds, 'partner' as const] : cardIds
export const bank = (room: Room, includeBoard = false) => {
  const combined: Record<string, Question | { id: string; removed: true }> = Object.fromEntries([...defaults, ...(room.partnerUnlocked ? partnerQuestions : []), ...(includeBoard ? boardCells.map(cell => cell.question) : [])].map(q => [q.id, q]))
  Object.assign(combined, room.questions)
  return Object.values(combined).filter((q): q is Question => !('removed' in q) && (includeBoard || !boardById.has(q.id)) && (q.card !== 'partner' || room.partnerUnlocked === true))
}
export const eligible = (room: Room, card?: Card, special = false) => bank(room).filter(q =>
  q.active && q.special === special && !room.game.used?.[q.id] &&
  (special || ((q.card === 'partner' ? room.settings.cards.partner !== false : room.settings.cards[q.card]) && (!card || card === q.card) && (room.settings.level === 'all' || room.settings.level === q.level))))
export const boardOptions = (room: Room, card?: Card): typeof boardCells => boardCells.flatMap(cell => {
  const override = room.questions?.[cell.question.id]
  if (override && 'removed' in override) return []
  const question = override ? { ...override, card: cell.card, special: false } : cell.question
  if (!question.active || (card && cell.card !== card) || room.game.used?.[question.id] ||
      room.settings.cards[cell.card] === false || (room.settings.level !== 'all' && room.settings.level !== question.level)) return []
  return [{ ...cell, question }]
})
const choose = <T,>(options: T[], seed: number): T | undefined => options[Math.floor(seed * options.length)]

function orderFor(room: Room, seed: number) {
  const ordered = Object.keys(room.members).sort((a, b) => room.members[a].joinedAt - room.members[b].joinedAt || a.localeCompare(b))
  if (room.settings.mode === 'random') {
    let state = Math.floor(seed * 4294967296)
    for (let i = ordered.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      const j = Math.floor((state / 4294967296) * (i + 1))
      ;[ordered[i], ordered[j]] = [ordered[j], ordered[i]]
    }
  }
  return ordered
}

export function makeRoom(host: string, name: string, nickname: string, now: number, character?: RoomCharacter, photo?: string): Room {
  return { host, name, createdAt: now, settings: initialSettings,
    members: { [host]: { name: nickname, joinedAt: now, ...(character ? { character } : {}), ...(photo ? { photo } : {}) } }, admitted: { [host]: true },
    game: { rev: 0, status: 'lobby', paused: false, current: '', round: 0, shared: 0, remaining: 2 },
  }
}

export function resetRound(room: Room, seed: number, preferred?: string): Room {
  const order = orderFor(room, seed)
  const manual = room.settings.mode === 'host' || room.settings.mode === 'player'
  const planned = (room.game.planned || []).filter(id => room.members[id])
  const current = planned[0] || (room.settings.mode === 'open' ? '' : manual && preferred && order.includes(preferred) ? preferred : order[0])
  const { question: _question, roll: _roll, event: _event, invited: _invited, nominated: _nominated, awaiting: _awaiting, ...game } = room.game
  return { ...room, timer: undefined, game: { ...game, status: 'playing', paused: false, rev: game.rev + 1,
    round: game.round + 1, current, planned: planned.slice(1), order: order.filter(id => id !== current), remaining: room.settings.passes } }
}

export function removeMember(room: Room, id: string, seed: number): Room {
  if (room.host === id || !room.members[id]) return room
  const members = { ...room.members }
  delete members[id]
  const changed = { ...room, members, banned: { ...room.banned, [id]: true as const } }
  if (room.game.current === id && room.game.status === 'playing') {
    return advance(changed, false, seed, undefined, false)
  }
  return { ...changed, game: { ...room.game, order: (room.game.order || []).filter(uid => uid !== id) } }
}

export function advance(room: Room, completed: boolean, seed: number, preferred?: string, requireChoice = true, overrideOrder = false): Room {
  const old = room.game
  let order = (old.order || []).filter(id => room.members[id])
  const newRound = order.length === 0
  if (newRound) order = orderFor(room, seed)
  const manual = overrideOrder || room.settings.mode === 'host' || room.settings.mode === 'player'
  if (requireChoice && room.settings.mode === 'player' && !order.includes(preferred || '') && order.length > 1) {
    throw new Error('다음 참여자를 선택해 주세요.')
  }
  let current = manual && preferred && order.includes(preferred) ? preferred : order[0]
  if (newRound && !(manual && preferred) && current === old.current && order.length > 1) current = order[1]
  const planned = (old.planned || []).filter(id => room.members[id])
  if (!overrideOrder && planned.length) current = planned[0]
  else if (room.settings.mode === 'open' && !overrideOrder) current = ''
  const { question: _question, roll: _roll, event: _event, invited: _invited, nominated: _nominated, awaiting: _awaiting, ...game } = old
  const shared = old.shared + Number(completed)
  let spoken = old.spoken
  let skipped = old.skipped
  if (old.question && boardById.has(old.question.id)) {
    const speakers = old.invited?.length ? invitedSpeakers(old) : [old.current]
    spoken = { ...spoken }
    skipped = { ...skipped }
    for (const id of speakers.filter(id => room.members[id])) {
      if (completed) {
        spoken[id] = true
        delete skipped[id]
      } else {
        skipped[id] = true
      }
    }
  }
  const plannedDone = old.plannedOrder?.includes(old.current) && !old.plannedDone?.[old.current]
    ? { ...old.plannedDone, [old.current]: completed ? 'done' as const : 'pass' as const }
    : old.plannedDone
  return { ...room, timer: undefined, game: { ...game, rev: old.rev + 1, current, spoken, skipped, plannedDone, planned: planned.filter(id => id !== current), order: order.filter(id => id !== current),
    round: old.round + Number(newRound), remaining: room.settings.passes, shared } }
}

export const invitedSpeakers = (game: Game) => (game.invited || []).filter(id => id !== game.current)

export function speakerCandidates(game: Game, present: readonly string[], willing: readonly string[]) {
  return present.filter(id => id !== game.current && !game.invited?.includes(id) && (!game.skipped?.[id] || willing.includes(id)))
}

export function speakerPool(game: Game, present: readonly string[], willing: readonly string[]) {
  const available = speakerCandidates(game, present, willing)
  const fresh = available.filter(id => !game.spoken?.[id])
  return fresh.length ? fresh : available
}

export function applyAction(room: Room, actor: string, action: Action, seed: number, present?: readonly string[], at?: number, willing: readonly string[] = []): Room {
  const { game } = room
  if (game.roll && (at ?? Date.now()) < game.roll.revealAt) throw new Error('주사위가 멈출 때까지 기다려 주세요.')
  const picking = action.type === 'pick' || action.type === 'roll'
  const openPick = room.settings.mode === 'open' && game.current === '' && picking
  if (!room.members[actor] || (!openPick && actor !== game.current) || game.rev !== action.rev ||
      game.status !== 'playing' || game.reflectionUntil || miniBusy(room.mini) || game.paused || (game.event && !openPick) || game.awaiting != null) throw new Error('현재 화면에서 실행할 수 없는 요청이에요.')
  if (action.type === 'spin') {
    const cell = game.question && boardById.get(game.question.id)
    const chosen = invitedSpeakers(game)
    if (!cell || chosen.length >= speakerCount(cell)) throw new Error('이번 질문의 룰렛 추첨이 끝났어요.')
    if (game.invited?.includes(actor)) throw new Error('다른 참여자를 직접 지목해 주세요.')
    const winner = choose(speakerPool(game, (present || Object.keys(room.members)).filter(id => room.members[id]), willing), seed)
    if (!winner) throw new Error('룰렛에 넣을 참여자가 없어요.')
    return { ...room, game: { ...game, rev: game.rev + 1, invited: [...chosen, winner] } }
  }
  if (action.type === 'invite') {
    const cell = game.question && boardById.get(game.question.id)
    const invited = invitedSpeakers(game)
    const target = action.next
    if (!cell || !target || invited.length >= speakerCount(cell) ||
        !speakerCandidates(game, (present || Object.keys(room.members)).filter(id => room.members[id]), willing).includes(target)) {
      throw new Error('이 차례에는 이 참여자를 더 초대할 수 없어요.')
    }
    return { ...room, game: { ...game, rev: game.rev + 1, invited: [...invited, target],
      nominated: { ...game.nominated, [target]: true } } }
  }
  if (action.type === 'pass' || action.type === 'done') {
    if (action.type === 'done' && !game.question) throw new Error('먼저 질문 카드를 선택해 주세요.')
    if (room.settings.mode === 'host' && actor !== room.host) return { ...room, game: { ...game, rev: game.rev + 1, awaiting: action.type === 'done' } }
    return advance(room, action.type === 'done', seed, action.next, action.type === 'done' && (actor !== room.host || Boolean(action.next)))
  }
  const replacing = action.type === 'replace'
  if (replacing ? !game.question || game.remaining <= 0 : Boolean(game.question) || (!action.card && action.type !== 'roll')) {
    throw new Error('현재 질문을 바꿀 수 없어요.')
  }
  const fromBoard = action.type === 'roll' || (replacing && !!game.question && boardById.has(game.question.id))
  const question = fromBoard
    ? choose(boardOptions(room, replacing ? game.question?.card : undefined), seed)?.question
    : choose(eligible(room, replacing ? game.question?.card : action.card), seed)
  if (!question) throw new Error('열 수 있는 질문이 없어요. 진행자에게 알려 주세요.')
  const chosen = openPick ? { ...room, game: { ...game, current: actor, event: undefined, remaining: room.settings.passes, order: (game.order || []).filter(uid => uid !== actor) } } : room
  const revealed = reveal(chosen, question, chosen.game.remaining - Number(replacing))
  if (fromBoard && at !== undefined) {
    revealed.game.roll = { id: `${revealed.game.rev}-${question.id}`, startedAt: at, revealAt: at + revealMs }
  }
  return revealed
}

export function reveal(room: Room, question: Question, remaining = room.game.remaining): Room {
  return { ...room, timer: undefined, game: { ...room.game, rev: room.game.rev + 1, current: room.game.current || room.host, remaining, question, roll: undefined, invited: undefined, nominated: undefined,
    used: { ...room.game.used, [question.id]: true },
    usedCards: { ...room.game.usedCards, [question.card]: true } } }
}
