import assert from 'node:assert/strict'
import test from 'node:test'
import { applyAction, makeRoom, resetRound, advance } from '../src/game.ts'
import { applyMiniCommand, playMini, startMini, type Mini, type MiniCommand, type MiniKind } from '../src/mini-game.ts'
import { dialogues, jokes } from '../src/amen-data.ts'

const people = { host: { name: '하늘', joinedAt: 1 }, one: { name: '바다', joinedAt: 2 }, two: { name: '햇살', joinedAt: 3 } }
const room = () => ({ ...makeRoom('host', '테스트 모임', '하늘', 1), members: people })
const command = (game: MiniKind, revision = 0, stamp = 'minitest') =>
  ({ kind: 'start', game, purpose: 'order', exclude: false, revision, stamp } as const)
const begin = (kind: MiniKind) => startMini(command(kind), people, 'one', 1000, .71, [])!
const roll = (mini: Mini, uid: string, seed: number, wave = mini.wave) =>
  playMini(mini, { kind: 'roll', id: mini.id, stamp: 'roll', wave }, uid, 2000, seed)
const gift = (mini: Mini, uid: string, box: number, seed: number) =>
  playMini(mini, { kind: 'gift', id: mini.id, stamp: 'gift', box }, uid, 2000, seed)

test('original dialogue and joke collections have distinct IDs, durations and both minimum category counts', () => {
  assert.ok(dialogues.length >= 100)
  assert.equal(new Set(dialogues.map(item => item.id)).size, dialogues.length)
  assert.ok(jokes.filter(joke => joke.category === 'bible').length >= 30)
  assert.ok(jokes.filter(joke => joke.category === 'general').length >= 70)
  assert.equal(new Set(jokes.map(item => item.id)).size, jokes.length)
  assert.equal(new Set(jokes.map(item => item.question)).size, jokes.length)
  assert.ok(jokes.every(joke => joke.question && joke.answer && joke.durationMs === 6000))
})

test('roulette, ladder and race each produce a shared permutation; ladder paths match their exits', () => {
  for (const kind of ['roulette', 'ladder', 'race'] as const) {
    const mini = begin(kind)
    assert.deepEqual([...mini.order!].sort(), Object.keys(people).sort())
    assert.deepEqual(mini, begin(kind))
    if (kind === 'race') assert.equal(Object.keys(mini.runners!).length, 3)
    if (kind === 'ladder') {
      const path = [...mini.roster]
      for (const { left } of mini.rungs!) [path[left], path[left + 1]] = [path[left + 1], path[left]]
      for (const [index, uid] of mini.order!.entries()) assert.equal(mini.exits![path.indexOf(uid)], index + 1)
    }
  }
  const one = startMini({ ...command('roulette'), purpose: 'next', exclude: true }, people, 'one', 1000, .4, ['one', 'two'])!
  assert.deepEqual(one.order, ['host'])
})

test('dice ignores duplicate and stale rolls, repeats only tied groups and sorts by the original toss first', () => {
  const first = roll(begin('dice'), 'host', .81)
  assert.equal(roll(first, 'host', .2), first)
  const tied = roll(roll(first, 'one', .82), 'two', .15)
  assert.deepEqual(tied.waiting?.sort(), ['host', 'one'])
  assert.equal(roll(tied, 'host', .2, 0), tied)
  assert.equal(roll(tied, 'two', .9), tied)
  const done = roll(roll(tied, 'host', .1), 'one', .91)
  assert.deepEqual(done.order, ['one', 'host', 'two'])
})

test('boxes and ranks are exclusive and every completed game includes each claimant once', () => {
  const first = gift(begin('gift'), 'one', 1, .5)
  assert.equal(gift(first, 'one', 0, .2), first)
  assert.equal(gift(first, 'two', 1, .3), first)
  const done = gift(gift(first, 'host', 0, .9), 'two', 2, .05)
  assert.deepEqual(done.order, ['two', 'one', 'host'])
  assert.equal(new Set(Object.values(done.boxes!).map(box => box.rank)).size, 3)
})

test('room start conflicts, result privileges, roster freeze and optional turn order are enforced', () => {
  const initial = room()
  const started = applyMiniCommand(initial, 'one', command('roulette'), 1000, .2)
  assert.equal(started.mini?.owner, 'one')
  assert.equal(applyMiniCommand(started, 'two', command('race'), 1000, .1), started)
  assert.equal(applyMiniCommand(started, 'unknown', { ...command('race'), revision: 1 }, 7000, .1), started)
  const use = { kind: 'apply', id: started.mini!.id, stamp: 'apply' } as const
  assert.equal(applyMiniCommand(started, 'two', use, 6000, .2), started)
  assert.equal(applyMiniCommand(started, 'one', use, 3000, .2), started)
  const stored = applyMiniCommand(started, 'one', use, 6000, .2)
  assert.deepEqual(stored.game.planned, started.mini?.order)
  const game = resetRound(stored, 0)
  assert.equal(game.game.current, stored.game.planned?.[0])
  const played = applyAction(game, game.game.current, { type: 'pick', rev: game.game.rev, card: 'grateful' }, .2)
  assert.equal(applyMiniCommand(played, 'one', command('gift', played.game.rev), 7000, .5), played)
  const next = advance(played, true, .2)
  assert.equal(next.game.current, stored.game.planned?.[1])
  assert.equal(next.game.plannedDone?.[played.game.current], 'done')
})

test('host can take over after starter leaves and remove an inactive player without corrupting the result', () => {
  const started = applyMiniCommand(room(), 'one', command('dice'), 1000, .1, ['one', 'host'])
  assert.deepEqual(started.mini?.roster, ['host', 'one'])
  const rollCommand: MiniCommand = { kind: 'roll', id: started.mini!.id, stamp: 'roll', wave: 0 }
  assert.equal(applyMiniCommand(started, 'two', rollCommand, 2000, .5), started)
  const withRoll = applyMiniCommand(started, 'host', rollCommand, 2000, .5)
  const drop: MiniCommand = { kind: 'drop', id: started.mini!.id, stamp: 'drop', target: 'one' }
  assert.equal(applyMiniCommand(withRoll, 'two', drop, 40000, .1, ['host']), withRoll)
  assert.equal(applyMiniCommand(withRoll, 'host', drop, 4000, .1, ['host', 'one']), withRoll)
  assert.deepEqual(applyMiniCommand(withRoll, 'host', drop, 4000, .1, ['host']).mini?.order, ['host'])
})
