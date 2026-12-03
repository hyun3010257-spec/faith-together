import { boardById, boardCells, topicIds, revealMs, rollPhase } from '../src/sharing-board.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, applyAction, cardIds, defaults, eligible, makeRoom, partnerQuestions, roomCards, removeMember, resetRound, speakerPool, type Room } from '../src/game.ts'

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

test('legacy event settings cannot trigger whole-group sharing', () => {
  let game = resetRound({ ...room(), settings: { ...room().settings, events: true } }, .2)
  for (let n = 0; n < 5; n++) game = step(pick(game), 'done')
  assert.equal(game.game.shared, 5)
  assert.equal(game.game.event, undefined)
  assert.equal(Object.keys(game.game.used!).length, 5)
})

test('the board has 36 unique coordinates split across four topics and six hidden cells', () => {
  assert.equal(boardById.size, 36)
  assert.equal(boardCells.filter(cell => cell.hidden).length, 6)
  for (const topic of topicIds) assert.equal(boardCells.filter(cell => cell.card === topic).length, 9)
})

test('a room shares one board roll and accepts at most two distinct invitations from the active player', () => {
  const initial = room()
  const open = resetRound({ ...initial, settings: { ...initial.settings, mode: 'open' } }, 0)
  const action = { type: 'roll', rev: open.game.rev } as const
  const first = applyAction(open, 'one', action, 0)
  assert.equal(first.game.question?.id, 'board-1-1')
  assert.throws(() => applyAction(first, 'two', action, 0))
  const invite = (value: Room, actor: string, next: string) =>
    applyAction(value, actor, { type: 'invite', rev: value.game.rev, next }, 0)
  assert.throws(() => invite(first, 'two', 'host'))
  assert.throws(() => invite(first, 'one', 'one'))
  const invited = invite(first, 'one', 'two')
  assert.throws(() => invite(invited, 'one', 'two'))
  const second = invite(invited, 'one', 'host')
  assert.deepEqual(second.game.invited, ['two', 'host'])
  assert.deepEqual(second.game.nominated, { two: true, host: true })
  const replacement = step(second, 'replace')
  assert.equal(replacement.game.question?.card, first.game.question?.card)
  assert.notEqual(replacement.game.question?.id, first.game.question?.id)
  assert.equal(replacement.game.invited, undefined)
  assert.equal(replacement.game.nominated, undefined)
  assert.equal(replacement.game.remaining, 1)
  const third = step(replacement, 'done')
  assert.equal(third.game.invited, undefined)
  assert.equal(third.game.current, '')
})

test('speakers exclude the roller and offline members, never repeat, and support replacing a legacy self-pick', () => {
  const starting = resetRound(room(), 0)
  const roll = applyAction(starting, 'host', { type: 'roll', rev: starting.game.rev }, 0)
  const draw = (state: Room, present = ['host', 'two', 'one']) =>
    applyAction(state, 'host', { type: 'spin', rev: state.game.rev }, 0, present)
  assert.throws(() => draw(roll, ['host']), /룰렛에 넣을 참여자가 없어요/)
  const first = draw(roll)
  const second = draw(first)
  assert.deepEqual(second.game.invited, ['two', 'one'])
  assert.equal(second.game.nominated, undefined)
  assert.throws(() => draw(second))
  assert.throws(() => applyAction(roll, 'one', { type: 'spin', rev: roll.game.rev }, 0))
  const legacy = { ...roll, game: { ...roll.game, invited: ['host', 'one'] } }
  const nominate = (next: string, present: string[]) =>
    applyAction(legacy, 'host', { type: 'invite', rev: legacy.game.rev, next }, 0, present)
  assert.throws(() => draw(legacy), /직접 지목/)
  assert.throws(() => nominate('host', ['host', 'one', 'two']))
  assert.throws(() => nominate('two', ['host', 'one']))
  assert.deepEqual(nominate('two', ['host', 'one', 'two']).game.invited, ['one', 'two'])
})

test('a board roll locks the turn until the shared reveal time and exhausts all 36 distinct cells', () => {
  const base = room()
  let state = resetRound({ ...base, settings: { ...base.settings, mode: 'open' } }, 0)
  for (let turn = 0; turn < 36; turn++) {
    const at = 10000 + turn * 5000
    const actor = turn % 2 ? 'two' : 'one'
    const rolled = applyAction(state, actor, { type: 'roll', rev: state.game.rev }, 0, undefined, at)
    assert.equal(rolled.game.question?.id, boardCells[turn].question.id)
    assert.equal(rollPhase(rolled.game.roll, at), 'rolling')
    assert.equal(rollPhase(rolled.game.roll, at + 1500), 'row')
    assert.equal(rollPhase(rolled.game.roll, at + 1700), 'cell')
    const action = { type: turn % 2 ? 'pass' : 'done', rev: rolled.game.rev } as const
    assert.throws(() => applyAction(rolled, actor, action, 0, undefined, at + revealMs - 1))
    state = applyAction(rolled, actor, action, 0, undefined, at + revealMs)
    assert.equal(state.game.roll, undefined)
  }
  assert.equal(Object.keys(state.game.used!).length, 36)
  assert.throws(() => applyAction(state, 'host', { type: 'roll', rev: state.game.rev }, 0))
})

test('completed sharing is counted once and PASS requires a return request before the next draw', () => {
  const initial = resetRound(room(), 0)
  const roll = applyAction(initial, 'host', { type: 'roll', rev: initial.game.rev }, 0)
  const draw = applyAction(roll, 'host', { type: 'spin', rev: roll.game.rev }, 0, ['two'])
  const completed = advance(draw, true, 0)
  assert.deepEqual(completed.game.spoken, { two: true })
  const secondRoll = applyAction(completed, 'one', { type: 'roll', rev: completed.game.rev }, 0)
  const passed = advance(secondRoll, false, 0)
  assert.deepEqual(speakerPool(passed.game, ['two', 'one', 'host'], []), ['host'])
  assert.deepEqual(speakerPool(passed.game, ['two', 'one', 'host'], ['one']), ['one', 'host'])
  assert.ok(boardCells.every(cell => cell.followUp))
})

test('an exhausted category fails without choosing repeats', () => {
  let game = resetRound(room(), .2)
  for (let n = 0; n < 20; n++) game = step(pick(game), 'pass')
  assert.equal(eligible(game, 'grateful').length, 0)
  assert.throws(() => pick(game))
})

test('balance rounds start with mountains and sea and use every question before recycling', () => {
  let round: BalanceRound | undefined
  const questions = new Set()
  for (let i = 0; i < balanceQuestions.length; i++) {
    round = nextBalanceRound(round, String(i), .48, { 'player-1': true })
    if (!i) assert.equal(round.questionId, 'mountain-sea')
    questions.add(round.questionId)
  }
  assert.equal(questions.size, balanceQuestions.length)
  assert.notEqual(nextBalanceRound(round, 'again', .48, { 'player-1': true }).questionId, round?.questionId)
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
import { balanceQuestions, nextBalanceRound, type BalanceRound } from '../src/balance-game.ts'
