import type { Member, Room } from './game.ts'

export const miniNames = { roulette: '랜덤 룰렛', dice: '주사위 굴리기', ladder: '사다리 타기', gift: '선물 상자 뽑기', race: '믿음 친구들 달리기' } as const
export type MiniKind = keyof typeof miniNames
export type Purpose = 'next' | 'order' | 'presenter' | 'fun'
const raceCast = ['amen', 'thanks', 'grow', 'gospel', 'shalom', 'word'] as const
export type Mini = {
  id: string; owner: string; kind: MiniKind; purpose: Purpose; members: Record<string, string>; roster: string[];
  phase: 'collecting' | 'result'; startsAt: number; revealAt: number; wave: number; waveSince?: number; boxCount?: number; waiting?: string[];
  order?: string[]; rolls?: Record<string, number[]>; boxes?: Record<string, { index: number; rank: number }>;
  runners?: Record<string, (typeof raceCast)[number]>; rungs?: { left: number }[]; exits?: number[]; excluded?: boolean;
}
export type MiniCommand =
  | { kind: 'start'; stamp: string; game: MiniKind; purpose: Purpose; exclude: boolean; revision: number }
  | { kind: 'roll' | 'gift' | 'apply' | 'cancel' | 'drop'; stamp: string; id: string; wave?: number; box?: number; target?: string }

export const miniBusy = (mini: Mini | undefined, now = Date.now()) => !!mini && (mini.phase === 'collecting' || mini.revealAt > now)
const shuffled = <T,>(values: readonly T[], random: () => number) => {
  const out = [...values]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const old = out[i]
    out[i] = out[j]
    out[j] = old
  }
  return out
}
export function seededRandom(seed: number) {
  let value = Math.floor(seed * 4294967296)
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    return value / 4294967296
  }
}

export function startMini(command: Extract<MiniCommand, { kind: 'start' }>, members: Record<string, Member>,
  owner: string, now: number, seed: number, used: string[]): Mini | undefined {
  if (!Object.hasOwn(miniNames, command.game) || !['next', 'order', 'presenter', 'fun'].includes(command.purpose)) return
  const random = seededRandom(seed)
  const roster = Object.keys(members).sort((a, b) => members[a].joinedAt - members[b].joinedAt)
  if (!roster.length) return
  const { game: kind, purpose } = command
  const remaining = roster.filter(id => !used.includes(id))
  const excluded = kind === 'roulette' && command.exclude && remaining.length > 0
  const choices = excluded ? remaining : roster
  const collecting = kind === 'dice' || kind === 'gift'
  const mini: Mini = { id: command.stamp, kind, purpose, roster: kind === 'roulette' ? choices : roster,
    owner, members: Object.fromEntries(roster.map(id => [id, members[id].name])),
    phase: collecting ? 'collecting' : 'result', startsAt: now,
    revealAt: collecting ? 0 : now + (kind === 'race' ? 6600 : 3600), wave: 0,
    ...(collecting ? { waiting: roster, waveSince: now } : {}), ...(kind === 'gift' ? { boxCount: roster.length } : {}), ...(excluded ? { excluded: true } : {}) }
  if (kind === 'ladder') {
    const rungs = roster.length > 1 ? Array.from({ length: Math.min(18, roster.length * 3) }, () => ({
      left: Math.floor(random() * (roster.length - 1)),
    })) : []
    const end = [...roster]
    for (const { left } of rungs) [end[left], end[left + 1]] = [end[left + 1], end[left]]
    const exits = shuffled(roster.map((_, i) => i + 1), random)
    mini.rungs = rungs
    mini.exits = exits
    mini.order = [...end].sort((a, b) => exits[end.indexOf(a)] - exits[end.indexOf(b)])
  } else if (!collecting) {
    const order = shuffled(mini.roster, random)
    if (kind === 'race') mini.runners = Object.fromEntries(roster.map(id => [id, raceCast[Math.floor(random() * raceCast.length)]]))
    mini.order = (purpose === 'next' || purpose === 'presenter') && kind === 'roulette' ? order.slice(0, 1) : order
  }
  return mini
}


function settleDice(mini: Mini, rolls: Record<string, number[]>, now: number): Mini {
  const groups = new Map<string, string[]>()
  for (const id of mini.roster) {
    const key = rolls[id].join(',')
    groups.set(key, [...(groups.get(key) || []), id])
  }
  const tied = [...groups.values()].filter(group => group.length > 1).flat()
  if (tied.length) return { ...mini, rolls, waiting: tied, wave: mini.wave + 1, waveSince: now }
  const order = [...mini.roster].sort((a, b) => {
    const left = rolls[a], right = rolls[b]
    for (let i = 0; i < Math.min(left.length, right.length); i++) if (left[i] !== right[i]) return right[i] - left[i]
    return 0
  })
  return { ...mini, phase: 'result', revealAt: now, rolls, order, waiting: undefined }
}

export function removeMiniPlayer(mini: Mini, uid: string, now: number): Mini | undefined {
  if (mini.phase !== 'collecting' || !mini.waiting?.includes(uid)) return mini
  const roster = mini.roster.filter(player => player !== uid)
  if (!roster.length) return undefined
  const waiting = mini.waiting.filter(player => player !== uid)
  const changed = { ...mini, roster, waiting }
  if (waiting.length) return changed
  if (mini.kind === 'dice') return settleDice(changed, mini.rolls || {}, now)
  const boxes = mini.boxes || {}
  return { ...changed, waiting: undefined, phase: 'result', revealAt: now,
    order: [...roster].sort((a, b) => boxes[a].rank - boxes[b].rank) }
}

export function playMini(mini: Mini, command: MiniCommand, uid: string, now: number, seed: number): Mini {
  if (command.kind === 'start' || command.id !== mini.id || mini.phase !== 'collecting' || !mini.waiting?.includes(uid)) return mini
  const waiting = mini.waiting.filter(id => id !== uid)
  if (command.kind === 'roll' && mini.kind === 'dice' && command.wave === mini.wave) {
    const rolls = { ...mini.rolls, [uid]: [...(mini.rolls?.[uid] || []), Math.floor(seed * 6) + 1] }
    if (waiting.length) return { ...mini, waiting, rolls }
    return settleDice(mini, rolls, now)
  }
  if (command.kind === 'gift' && mini.kind === 'gift' && Number.isInteger(command.box) &&
      command.box! >= 0 && command.box! < (mini.boxCount || mini.roster.length)) {
    const existing = Object.values(mini.boxes || {})
    if (existing.some(box => box.index === command.box)) return mini
    // Assigning at reveal is equivalent to drawing a hidden permutation and keeps unopened ranks private.
    const ranks = Array.from({ length: mini.boxCount || mini.roster.length }, (_, index) => index + 1).filter(rank => !existing.some(box => box.rank === rank))
    const boxes = { ...mini.boxes, [uid]: { index: command.box!, rank: ranks[Math.floor(seed * ranks.length)] } }
    if (waiting.length) return { ...mini, boxes, waiting }
    return { ...mini, phase: 'result', revealAt: now, boxes, waiting: undefined,
      order: [...mini.roster].sort((a, b) => boxes[a].rank - boxes[b].rank) }
  }
  return mini
}

export function applyMiniCommand(room: Room, uid: string, command: MiniCommand, now: number, seed: number, present?: string[]): Room {
  if (!room.members[uid] || room.game.status === 'ended') return room
  const current = room.mini
  const questionActive = room.game.paused || !!room.game.reflectionUntil || !!room.game.question || !!room.game.event || room.game.awaiting != null
  if (command.kind === 'start') {
    if (command.revision !== room.game.rev || questionActive || miniBusy(current, now) || current?.id === command.stamp ||
      room.miniApplied === command.stamp) return room
    const members = present ? Object.fromEntries(Object.entries(room.members).filter(([id]) => id === uid || present.includes(id))) : room.members
    const mini = startMini(command, members, uid, now, seed, room.rouletteUsed || [])
    if (!mini) return room
    const rouletteUsed = mini.kind === 'roulette' && mini.order && command.exclude
      ? [...new Set([...(mini.excluded ? room.rouletteUsed || [] : []), ...mini.order])]
      : room.rouletteUsed
    return { ...room, mini, rouletteUsed, game: { ...room.game, rev: room.game.rev + 1 } }
  }
  if (!current || command.id !== current.id) return room
  if (command.kind === 'cancel') return uid === current.owner || uid === room.host ? { ...room, mini: undefined } : room
  if (command.kind === 'drop') {
    if ((uid !== current.owner && uid !== room.host) || !command.target || (present?.includes(command.target) &&
        now - (current.waveSince ?? current.startsAt) < 30000)) return room
    const mini = removeMiniPlayer(current, command.target, now)
    return mini === current ? room : { ...room, mini }
  }
  if (command.kind === 'apply') {
    if (current.purpose === 'presenter' || current.purpose === 'fun') return room
    if ((uid !== current.owner && uid !== room.host) || questionActive || miniBusy(current, now) ||
      !current.order || room.miniApplied === current.id) return room
    const order = current.order.filter(id => room.members[id])
    if (!order.length) return room
    const planned = current.purpose === 'next' ? order.slice(0, 1) : order
    const game = room.game
    return { ...room, miniApplied: current.id, game: game.status === 'lobby'
      ? { ...game, rev: game.rev + 1, planned, plannedOrder: planned, plannedDone: undefined }
      : { ...game, rev: game.rev + 1, current: planned[0], planned: planned.slice(1), plannedOrder: planned, plannedDone: undefined,
        order: (game.order || []).filter(id => id !== planned[0]), remaining: room.settings.passes } }
  }
  const mini = playMini(current, command, uid, now, seed)
  return mini === current ? room : { ...room, mini }
}
