import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, applyAction, cardIds, defaults, eligible, makeRoom, partnerQuestions, roomCards, removeMember, resetRound, type Room } from '../src/game.ts'

function room() {
  const base = makeRoom('host', '모임', '진행자', 1)
  return { ...base, settings: { ...base.settings, mode: 'entry' as const }, members: { ...base.members, one: { name: '하나', joinedAt: 2 }, two: { name: '둘', joinedAt: 3 } } }
}
function pick(value: Room, card = 'grateful' as const) {
  return applyAction(value, value.game.current, { type: 'pick', card, rev: value.game.rev }, .01)
}
function step(value: Room, type: 'replace' | 'pass' | 'done', next?: string) {
  return applyAction(value, value.game.current, { type, rev: value.game.rev, next }, .05)
}

test('120 ordinary questions, five events, unique IDs and all depth levels per card', () => {
  assert.equal(defaults.filter(q => !q.special).length, 120)
  assert.equal(defaults.filter(q => q.special).length, 5)
  assert.equal(new Set(defaults.map(q => q.id)).size, defaults.length)
  for (const card of cardIds) {
    const list = defaults.filter(q => q.card === card && !q.special)
    assert.equal(list.length, 20)
    assert.equal(new Set(list.map(q => q.level)).size, 3)
  }
})

test('replacements consume two credits, keep the category, and never reuse question IDs', () => {
  const first = pick(resetRound(room(), .5))
  assert.equal(first.game.remaining, 2)
  const second = step(first, 'replace')
  const third = step(second, 'replace')
  assert.equal(second.game.remaining, 1)
  assert.equal(third.game.remaining, 0)
  assert.equal(third.game.question?.card, first.game.question?.card)
  assert.equal(Object.keys(third.game.used!).length, 3)
  assert.throws(() => step(third, 'replace'))
  const next = step(third, 'pass')
  assert.equal(next.game.current, 'one')
  assert.equal(next.game.remaining, 2)
  assert.equal(next.game.shared, 0)
  assert.equal(eligible(next, 'grateful').length, 17)
  assert.throws(() => applyAction(next, 'one', { type: 'pick', card: 'grateful', rev: third.game.rev }, 0))
  assert.throws(() => applyAction(next, 'two', { type: 'pick', card: 'grateful', rev: next.game.rev }, 0))
})

test('random round contains each person once, and a new round begins after all take a turn', () => {
  const initial = room()
  let game = resetRound({ ...initial, settings: { ...initial.settings, mode: 'random' } }, .28)
  const roster = new Set<string>()
  for (let i = 0; i < 3; i++) { roster.add(game.game.current); game = step(game, 'pass') }
  assert.equal(roster.size, 3)
  assert.equal(game.game.round, 2)
})

test('player picks next; PASS can fall back; host mode waits for host choice', () => {
  const initial = room()
  let game = resetRound({ ...initial, settings: { ...initial.settings, mode: 'player' } }, .28)
  assert.equal(step(game, 'pass').game.current, 'one')
  assert.equal(step(pick(game), 'done', 'two').game.current, 'two')
  game = resetRound({ ...initial, settings: { ...initial.settings, mode: 'host' } }, .2, 'one')
  const waiting = step(pick(game), 'done')
  assert.equal(waiting.game.awaiting, true)
  assert.throws(() => step(waiting, 'pass'))
  game = advance(waiting, waiting.game.awaiting!, 0, 'two')
  assert.equal(game.game.current, 'two')
  assert.equal(game.game.shared, 1)
  assert.equal(removeMember(game, 'two', .2).game.current, 'host')
})

test('an event appears after the configured number of completions and consumes its ID', () => {
  let game = resetRound(room(), .2)
  for (let n = 0; n < 5; n++) game = step(pick(game), 'done')
  assert.equal(game.game.shared, 5)
  assert.ok(game.game.event?.special)
  assert.ok(game.game.used?.[game.game.event!.id])
  assert.throws(() => step(game, 'pass'))
})

test('an exhausted category fails without choosing repeats', () => {
  let game = resetRound(room(), .2)
  for (let n = 0; n < 20; n++) game = step(pick(game), 'pass')
  assert.equal(eligible(game, 'grateful').length, 0)
  assert.throws(() => pick(game))
})


test('open mode lets any member claim one turn, locks to the first actor, and reopens after completion', () => {
  const initial = room()
  const open = resetRound({ ...initial, settings: { ...initial.settings, mode: 'open' } }, 0)
  assert.equal(open.game.current, '')
  const action = { type: 'pick', card: 'grateful', rev: open.game.rev } as const
  assert.throws(() => applyAction(open, 'outsider', action, 0))
  const claimed = applyAction(open, 'two', action, 0)
  assert.equal(claimed.game.current, 'two')
  assert.throws(() => applyAction(claimed, 'one', action, 0))
  assert.throws(() => applyAction(claimed, 'one', { type: 'replace', rev: claimed.game.rev }, 0))
  const next = step(claimed, 'done')
  assert.equal(next.game.current, '')
  const second = applyAction(next, 'one', { ...action, rev: next.game.rev }, 0)
  assert.equal(second.game.current, 'one')
  assert.notEqual(second.game.question?.id, claimed.game.question?.id)
})

test('partner questions stay outside the room deck until discovery, then share normal pick and replacement rules', () => {
  assert.equal(partnerQuestions.length, 20)
  assert.equal(new Set(partnerQuestions.map(q => q.id)).size, 20)
  const game = resetRound(room(), 0)
  assert.equal(roomCards(game).length, 6)
  assert.equal(eligible(game, 'partner').length, 0)
  const action = { type: 'pick', card: 'partner', rev: game.game.rev } as const
  assert.throws(() => applyAction(game, game.game.current, action, 0))
  const unlocked = { ...game, partnerUnlocked: true as const }
  assert.equal(roomCards(unlocked).length, 7)
  const picked = applyAction(unlocked, unlocked.game.current, action, 0)
  const replaced = step(picked, 'replace')
  assert.equal(picked.game.question?.card, 'partner')
  assert.equal(replaced.game.question?.card, 'partner')
  assert.notEqual(replaced.game.question?.id, picked.game.question?.id)
  assert.equal(replaced.game.remaining, 1)
})