import { Dices, RotateCcw, Shuffle, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { boardById, boardCells, rollPhase, rowStopMs, columnStopMs, revealMs, type BoardRoll, speakerCount, topicIds, topics, type BoardCell } from './sharing-board'
import { amenEnabled } from './Amen'
import { CharacterArt, type Character } from './Characters'
import { WeeklyPractice } from './WeeklyPractice'
import { RoomAvatar } from './RoomAppearance'
import type { Member } from './game'
import './sharing-board.css'

const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
const turns = ['', 'rotateY(0deg)', 'rotateX(-90deg)', 'rotateY(-90deg)', 'rotateY(90deg)', 'rotateX(90deg)', 'rotateY(180deg)']
type Phase = ReturnType<typeof rollPhase>

export function useRollPhase(roll?: BoardRoll, offset = 0) {
  const [, update] = useState(0)
  useEffect(() => {
    if (!roll) return
    const refresh = () => update(value => value + 1)
    const now = Date.now() + offset
    const timers = [roll.startedAt + rowStopMs, roll.startedAt + columnStopMs, roll.revealAt]
      .filter(at => at >= now).map(at => window.setTimeout(refresh, at - now + 1))
    document.addEventListener('visibilitychange', refresh)
    return () => { timers.forEach(window.clearTimeout); document.removeEventListener('visibilitychange', refresh) }
  }, [roll?.id, roll?.startedAt, roll?.revealAt, offset])
  return rollPhase(roll, Date.now() + offset)
}

function DicePair({cell, phase, delay}: { cell?: BoardCell; phase: Phase; delay: number }) {
  const [lag] = useState(() => delay)
  return <div className="board-dice-pair" role="img" aria-label={phase === 'rolling' || phase === 'row' ? '주사위 굴리는 중' :
    cell ? `세로 주사위 ${cell.row}, 가로 주사위 ${cell.column}` : '세로와 가로 주사위'}>
    {[cell?.row ?? 1, cell?.column ?? 1].map((value, i) => {
      const moving = phase === 'rolling' || (i === 1 && phase === 'row')
      return <div key={i} className={`dice-station die-color-${i}`}>
        <div className="dice-view"><div className={'dice-tumbler' + (moving ? ' tumbling' : '')}
          style={{ animationDelay: `-${lag}ms`, animationDuration: `${i ? columnStopMs : rowStopMs}ms` }}>
          <div className="dice-cube" style={{ transform: turns[value] }}>
            {[1, 2, 3, 4, 5, 6].map(n => <div className={`cube-face face-${n}`} key={n}>
              {Array.from({ length: 9 }, (_, j) => <i className={pips[n].includes(j) ? 'pip-on' : ''} key={j}/>)}</div>)}
          </div></div></div>
        <span>{i ? '가로' : '세로'} {cell && !moving ? value : '주사위'}</span>
      </div>
    })}
  </div>
}

function boardCharacter(cell: BoardCell): Character {
  if (cell.card === 'practice') return 'gospel'
  if (cell.card === 'grateful') return 'thanks'
  if (cell.card === 'word') return cell.row % 2 ? 'word' : 'shalom'
  return cell.row % 2 ? 'amen' : 'grow'
}

export function SharingBoard({ selected, used, onRoll, disabled, remaining, phase, roll, time, rollHint }: {
  phase: Phase; roll?: BoardRoll; time: number
  selected?: BoardCell
  used?: Record<string, true>
  onRoll?: () => void
  disabled?: boolean
  remaining: number
  rollHint?: string
}) {
  const landed = phase === 'cell' || phase === 'revealed'
  const complete = boardCells.every(cell => used?.[cell.question.id]) && !selected
  const mascot = selected && amenEnabled() && (phase === 'cell' ? boardCharacter(selected) :
    phase === 'rolling' && roll && roll.startedAt % 100 < 15 ? 'amen' : undefined)
  return <section data-phase={phase} className="panel sharing-board" aria-label="주사위 신앙 나눔판">
    <div className="sharing-head">
      <div><h2>주사위 신앙 나눔판</h2><p className="muted">두 주사위가 만나는 칸에서 오늘의 이야기를 열어요.</p></div>
    </div>
    <div className="board-launch">
      <DicePair key={roll?.id ?? selected?.question.id ?? 'idle'} cell={selected} phase={phase} delay={roll ? Math.max(0, time - roll.startedAt) : 0}/>
      {onRoll && <button type="button" className="primary" onClick={onRoll} disabled={disabled || !remaining}><Dices size={20}/> 주사위 굴리기</button>}
      {rollHint && <p className="muted">{rollHint}</p>}
    </div>
    {mascot && <div className="board-cameo"><CharacterArt character={mascot} pose="peek"/><span>{phase === 'rolling' ? '어떤 질문이 나올까양?' : selected?.hidden ? '히든 질문 발견!' : '이 칸에서 이야기를 나눠요.'}</span></div>}
    <div className="sharing-key">{topicIds.map(id => <span className={`sharing-${id}`} key={id}>{topics[id].title}</span>)}<span className="sharing-secret"><Sparkles size={14}/> 히든 질문</span></div>
    <table className={'sharing-grid' + (selected && landed ? ' board-focus' : '')} aria-label="세로 주사위와 가로 주사위 좌표">
      <thead><tr><th scope="col"><Dices size={17} aria-hidden="true"/><span className="sr-only">세로 / 가로</span></th>{[1, 2, 3, 4, 5, 6].map(n => <th key={n} scope="col">{n}</th>)}</tr></thead>
      <tbody>{[1, 2, 3, 4, 5, 6].map(row => <tr key={row}><th scope="row">{row}</th>
        {boardCells.slice((row - 1) * 6, row * 6).map(cell => {
          const active = selected?.question.id === cell.question.id
          const current = active && landed
          const rowLit = phase !== 'rolling' && selected?.row === cell.row
          const columnLit = landed && selected?.column === cell.column
          const spent = !!used?.[cell.question.id] && !active
          const concealed = cell.hidden && !current
          return <td key={cell.column} className={`${concealed ? 'sharing-secret' : 'sharing-' + cell.card}${spent ? ' sharing-spent' : ''}${rowLit ? ' row-lit' : ''}${columnLit ? ' column-lit' : ''}`} aria-current={current ? 'true' : undefined}>
            <span aria-label={spent ? '사용 완료' : concealed ? '히든 질문' : topics[cell.card].title}>
              {spent ? '✓' : concealed ? <Sparkles size={17} aria-hidden="true"/> : topics[cell.card].short}
            </span>
          </td>
        })}</tr>)}</tbody>
    </table>
    <p className="sharing-status" role="status">{complete ? '모든 질문을 함께 나눴어요!' : phase === 'rolling' ? '주사위를 굴리는 중이에요.' : phase === 'row' ? `세로 ${selected?.row}칸` : selected ? `세로 ${selected.row} · 가로 ${selected.column}${selected.hidden ? ' · 히든 질문 발견!' : ''}` : remaining ? `열리지 않은 질문 ${remaining}개` : '열 수 있는 질문을 모두 나눴어요.'}</p>
    {complete && <p>함께해서 고마워요!</p>}
  </section>
}

export function BoardQuestion({ cell, text }: { cell: BoardCell; text: string }) {
  return <article className={`panel sharing-question sharing-${cell.card}${cell.hidden ? ' board-hidden-card' : ''}`} aria-live="polite" key={cell.question.id}>
    {cell.hidden && <div className="hidden-discovery">{amenEnabled() && <CharacterArt character={boardCharacter(cell)} pose="peek"/>}<strong>✦ 히든 질문 발견!</strong></div>}
    <div className="kicker">{topics[cell.card].title}</div>
    <h2>{text}</h2>
    <details className="board-answer-tip"><summary>답변 힌트 보기</summary><p>{text === cell.question.text ? cell.tip : '기억나는 장면이나 생각 한 가지부터 짧게 이야기해 보세요.'}</p></details>
    <details className="board-answer-tip"><summary>한 번 더 묻기</summary><p>{text === cell.question.text ? cell.followUp : '그렇게 느끼게 된 장면이 있었어요?'}</p></details>
    {cell.hidden && <p>히든 질문이에요. 최대 두 분의 답을 들어봐요.</p>}
    <small>나누고 싶은 만큼만 말해도 좋아요. 대답은 건너뛸 수 있어요.</small>
  </article>
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export type RoulettePerson = Pick<Member, 'name' | 'character' | 'photo'> & { id: string }

export function TurnDialog({ cell, text, dismiss, candidates, winners, onSpin, spinDisabled, needsNomination, nominees, onNominate, progress, openBalance, nominationNotice, children }: {
  cell: BoardCell; text?: string; dismiss?: () => void; candidates: RoulettePerson[]; winners: RoulettePerson[]
  onSpin?: () => void; spinDisabled?: boolean; needsNomination?: boolean
  nominees: { id: string; name: string }[]; onNominate?: (id: string) => void
  progress?: string; openBalance?: () => void; nominationNotice?: ReactNode; children?: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [beat, setBeat] = useState(0)
  const [revealed, setRevealed] = useState(winners.length)
  const [nominee, setNominee] = useState('')
  const spinning = !reduced() && revealed < winners.length
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  useEffect(() => {
    if (!spinning) return
    let tick = 0
    let timer: number
    function advance() {
      setBeat(++tick)
      if (tick < 18) timer = window.setTimeout(advance, 43 + tick * tick * .9)
      else setRevealed(winners.length)
    }
    advance()
    return () => window.clearTimeout(timer)
  }, [spinning, winners.length])
  const roster = [...new Map([...candidates, ...winners].map(person => [person.id, person])).values()]
  const shown = reduced() ? winners : winners.slice(0, revealed)
  const selectedNominee = nominees.some(person => person.id === nominee) ? nominee : ''
  const full = winners.length >= speakerCount(cell)
  return <dialog ref={dialog} className="board-dialog" aria-labelledby="board-dialog-title" onCancel={event => { event.preventDefault(); dismiss?.() }}>
    <div className="board-dialog-top"><h2 id="board-dialog-title">이번 차례</h2><div className="button-row">
      {openBalance && <button type="button" className="secondary" onClick={openBalance}>밸런스 게임 열기</button>}
      {dismiss && <button type="button" className="secondary" onClick={dismiss}>판 보기</button>}
    </div></div>
    {nominationNotice}
    <div className="card-position" role="img" aria-label={`세로 주사위 ${cell.row}, 가로 주사위 ${cell.column}`}>
      <div className="coordinate-map" aria-hidden="true">{boardCells.map(c => <i key={c.question.id} className={c === cell ? 'map-selected' : c.row === cell.row || c.column === cell.column ? 'map-line' : ''}/>)}</div>
      <strong>세로 {cell.row} · 가로 {cell.column}　[{cell.row}, {cell.column}]</strong>
    </div>
    <>
      <BoardQuestion cell={cell} text={text ?? cell.question.text}/>
      <section className="board-roulette" aria-label="이름 룰렛">
        {progress && <p role="status">{progress}</p>}
        <div className="board-roulette-top"><h3>누가 답할까요?</h3>
        {onSpin && <button type="button" className="primary" disabled={spinDisabled || spinning || needsNomination || !candidates.length || full} onClick={onSpin}><Shuffle size={17}/> 이름 룰렛 돌리기</button>}</div>
        {spinning && <div className="board-wheel" aria-hidden="true">
          {[-1, 0, 1].map(step => {
            const person = roster[(beat + roster.length + step) % roster.length]
            return <div className="board-wheel-person" data-current={step === 0} key={`${beat}-${step}`}>
              <RoomAvatar {...person}/><span>{person.name}</span>
            </div>
          })}
        </div>}
        {!spinning && !shown.length && !needsNomination && <p className="muted">{candidates.length ? '질문을 읽고 이름 룰렛을 돌려요. 주사위를 굴린 사람은 후보에서 빠져요.' : '지금 룰렛에 넣을 다른 참여자가 없어요.'}</p>}
        {!!shown.length && <div className="board-winner" aria-live="polite">{shown.map((person, index) => <div className="board-picked" key={person.id}>
          {index > 0 && <span aria-hidden="true"> · </span>}<RoomAvatar {...person}/><span>{person.name} 님</span>
        </div>)}</div>}
        {!spinning && needsNomination && <p role="status">{nominees.length ? '주사위를 굴린 사람의 이름이 나왔어요. 답할 사람을 직접 지정해 주세요.' : '지금 지목할 다른 참여자가 없어요.'}</p>}
        {!spinning && !full && onNominate && !!nominees.length && <div className="button-row board-turn-buttons">
          <label className="inline-label">답할 사람 직접 고르기
            <select value={selectedNominee} disabled={spinDisabled} onChange={event => setNominee(event.target.value)}>
              <option value="">참여자를 선택해 주세요</option>
              {nominees.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </label>
          <button type="button" className="secondary" disabled={spinDisabled || !selectedNominee} onClick={() => onNominate(selectedNominee)}>지목하기</button>
        </div>}
      </section>
      {!spinning && children}
    </>
  </dialog>
}

export function HomeSharingBoard() {
  const [seen, setSeen] = useState<Record<string, true>>({})
  const [timing, setTiming] = useState<BoardRoll>()
  const time = Date.now()
  const phase = useRollPhase(timing)
  const [current, setCurrent] = useState<string>()
  const [names, setNames] = useState('')
  const [rollerName, setRollerName] = useState('')
  const [winners, setWinners] = useState<string[]>([])
  const [spoken, setSpoken] = useState<string[]>([])
  const [skipped, setSkipped] = useState<string[]>([])
  const [closing, setClosing] = useState(false)
  const [practice, setPractice] = useState<string>()
  const participants = [...new Set(names.split(/[,\n]/).map(name => name.trim()).filter(Boolean))]
  const roller = participants.includes(rollerName) ? rollerName : participants[0]
  const [turn, setTurn] = useState(1)
  const available = boardCells.filter(cell => !seen[cell.question.id])
  function roll() {
    if (current || closing || !available.length) return
    const cell = available[Math.floor(Math.random() * available.length)]
    const startedAt = Date.now()
    setTiming({ id: `${startedAt}-${cell.question.id}`, startedAt, revealAt: startedAt + revealMs })
    setCurrent(cell.question.id)
    setWinners([])
    setSeen({ ...seen, [cell.question.id]: true })
  }
  const cell = current ? boardById.get(current) : undefined
  const eligible = participants.filter(name => name !== roller && !winners.includes(name) && !skipped.includes(name))
  const fresh = eligible.filter(name => !spoken.includes(name))
  const pool = fresh.length ? fresh : eligible
  function nominate(name: string) {
    if (!cell || winners.length >= speakerCount(cell) || !eligible.includes(name)) return
    setWinners([...winners, name])
  }
  function spin() {
    if (!pool.length) return
    nominate(pool[Math.floor(Math.random() * pool.length)])
  }
  function next(completed: boolean) {
    if (completed) setSpoken([...new Set([...spoken, ...winners])])
    else setSkipped([...new Set([...skipped, ...winners])])
    setTiming(undefined); setCurrent(undefined); setTurn(turn + 1)
  }
  return <div className="sharing-page">
    <section className="panel"><label className="form">참여자 이름
      <textarea value={names} onChange={event => setNames(event.target.value)} placeholder="지민, 민수, 하늘" maxLength={800}/>
    </label><p className="muted">쉼표나 줄바꿈으로 이름을 구분해 주세요. {participants.length ? `${participants.length}명 입력됨` : ''}</p>
    {!!participants.length && <label className="form">주사위를 굴릴 사람
      <select value={roller} onChange={event => setRollerName(event.target.value)}>
        {participants.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
    </label>}</section>
    <p><strong>{turn}번째 차례</strong></p>
    <SharingBoard phase={phase} roll={timing} time={time} selected={cell} used={seen} onRoll={roll} disabled={!!cell || closing} remaining={available.length}/>
    <div className="button-row"><button type="button" className="secondary" disabled={!!cell} aria-expanded={closing}
      onClick={() => setClosing(!closing)}>{closing ? '마무리 닫기' : '마무리'}</button></div>
    {(closing || practice) && <WeeklyPractice key={practice} saved={practice} onSave={closing ? setPractice : undefined}/>}
    {cell && phase === 'revealed' && <TurnDialog key={cell.question.id} cell={cell} candidates={pool.map(name => ({ id: name, name }))}
      winners={winners.map(name => ({ id: name, name }))} onSpin={spin} onNominate={nominate} nominees={eligible.map(name => ({ id: name, name }))}
      progress={participants.length ? `나눔 완료 ${participants.filter(name => spoken.includes(name)).length} / ${participants.length}명` : undefined}>
      <div className="button-row"><button className="primary" onClick={() => next(true)}>나눔 완료 · 다음 차례</button>
      <button className="secondary" onClick={() => next(false)}>PASS · 질문 건너뛰기</button></div>
    </TurnDialog>}
    {!cell && <div className="button-row">
      {participants.filter(name => skipped.includes(name)).map(name => <button className="secondary" key={name} onClick={() => setSkipped(skipped.filter(id => id !== name))}>{name} 님 다시 참여</button>)}
      <button className="secondary" disabled={turn === 1} onClick={() => { setSeen({}); setSpoken([]); setSkipped([]); setTurn(1) }}><RotateCcw size={17}/> 처음부터</button>
    </div>}
  </div>
}
