import { useState, type CSSProperties } from 'react'
import { ChevronDown, Dices, Flag, Gift, ListOrdered, Play, X } from 'lucide-react'
import { AmenArt, AmenMascot, JokePanel } from './Amen'
import { CharacterArt } from './Characters'
import { RoomAvatar } from './RoomAppearance'
import { validName, type Member } from './game'
import { miniBusy, miniNames, playMini, startMini, type Mini, type MiniCommand, type MiniKind, type Purpose } from './mini-game'

const games = Object.keys(miniNames) as MiniKind[]
const gameLines = {
  roulette: ['누가 먼저 이야기할까양?', '오늘의 주인공은 바로!'],
  dice: ['오늘은 주사위도 햇살처럼 반짝이네요!', '어떤 순서든 함께해서 감사해요!'],
  ladder: ['어디로 가게 될까?', '순서가 정해졌어요!'],
  gift: ['어떤 선물이 들어 있을까요?', '두근두근! 순서를 확인해 보세요!'],
  race: ['준비하시고~ 출발!', '함께 달려 줘서 고마워요~'],
} as const
const swatches = ['#dac4eb', '#f8d6a8', '#b9dbcf', '#f0b8bc', '#d3e4a3', '#bdd4ec']
const fresh = () => crypto.randomUUID()
type Send = (command: MiniCommand, localActor?: string) => void

function Wheel({ mini, revealed, now, members }: { mini: Mini; revealed: boolean; now: number; members?: Record<string, Member> }) {
  const [delay] = useState(() => -Math.max(0, Math.min(now - mini.startsAt, 3600)))
  const count = mini.roster.length
  const winner = mini.roster.indexOf(mini.order?.[0] || '')
  const arc = 360 / count
  const stop = 1440 + 360 - (winner + .5) * arc
  const fill = mini.roster.map((_, index) => `${swatches[index % swatches.length]} ${index * arc}deg ${(index + 1) * arc}deg`).join(',')
  return <div className="mini-wheel-wrap">
    <div className="mini-wheel-marker" aria-hidden="true" />
    <div key={mini.id} className={`mini-wheel${revealed ? ' mini-wheel-ended' : ''}`}
      style={{ background: `conic-gradient(${fill})`, animationDelay: `${delay}ms`, '--mini-stop': `${stop}deg` } as CSSProperties} aria-hidden="true">
      {count <= 24 && mini.roster.map((uid, i) => {
        const angle = (i + .5) * arc * Math.PI / 180
        return <span key={uid} style={{ left: `${50 + 39 * Math.sin(angle)}%`, top: `${50 - 39 * Math.cos(angle)}%` }}>{i + 1}</span>
      })}
      <AmenArt className="mini-wheel-center" />
    </div>
    <ol className="mini-wheel-key">{mini.roster.map((uid, i) => <li key={uid}>
      <span className="mini-wheel-number" style={{ background: swatches[i % swatches.length] }}>{i + 1}</span>
      {members?.[uid] && <RoomAvatar {...members[uid]}/>}<span>{mini.members[uid]}</span>
    </li>)}</ol>
  </div>
}

function Ladder({ mini, uid, revealed }: { mini: Mini; uid: string; revealed: boolean }) {
  const dx = 84
  const rows = mini.rungs || []
  const width = mini.roster.length * dx
  const height = rows.length * 18 + 94
  const x = (index: number) => index * dx + dx / 2
  const y = (index: number) => 51 + index * 18
  const [focused, setFocused] = useState(mini.roster.includes(uid) ? uid : mini.roster[0])
  let column = mini.roster.indexOf(focused)
  let route = `M${x(column)} 32`
  rows.forEach(({ left }, i) => {
    route += ` V${y(i)}`
    if (column === left || column === left + 1) {
      column = column === left ? left + 1 : left
      route += ` H${x(column)}`
    }
  })
  route += ` V${height - 31}`
  return <>
    <label className="inline-label">따라갈 참여자<select value={focused} onChange={event => setFocused(event.target.value)}>
      {mini.roster.map(id => <option key={id} value={id}>{mini.members[id]}</option>)}
    </select></label>
    <div className="mini-ladder-scroll" tabIndex={0} aria-label="사다리 도표">
      <svg role="img" aria-label="참여자별 사다리 경로" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {mini.roster.map((id, i) => <g key={id}>
          <foreignObject x={x(i) - 14} y="-4" width="28" height="23"><CharacterArt character="gospel" className="mini-ladder-fish" /></foreignObject>
          <text x={x(i)} y="28" textAnchor="middle">{mini.members[id].length > 7 ? mini.members[id].slice(0, 6) + '…' : mini.members[id]}</text>
          <line x1={x(i)} x2={x(i)} y1="32" y2={height - 31} />
          <text x={x(i)} y={height - 10} textAnchor="middle">{revealed ? mini.exits?.[i] : '?'}</text>
        </g>)}
        {rows.map(({ left }, i) => <line key={i} x1={x(left)} x2={x(left + 1)} y1={y(i)} y2={y(i)} />)}
        <path key={focused} d={route} pathLength={1} className="mini-ladder-path" />
      </svg>
    </div>
  </>
}

function Race({ mini, now }: { mini: Mini; now: number }) {
  const count = Math.max(0, Math.ceil((mini.startsAt + 3000 - now) / 1000))
  const fraction = Math.max(0, now - mini.startsAt - 3000)
  return <div className="mini-race">
    <p className="mini-count" role="status">{count ? `출발까지 ${count}` : now < mini.revealAt ? '출발!' : '결승선 도착!'}</p>
    <div className="mini-lanes">{mini.roster.map((uid, i) => {
      const index = mini.order?.indexOf(uid) ?? 0
      const duration = 1750 + 1550 * index / Math.max(1, mini.roster.length - 1)
      const current = Math.min(100, fraction / duration * 100)
      return <div className="mini-lane" key={uid}><div className="mini-runner" style={{ '--race-position': current / 100 } as CSSProperties}>
        <span>{mini.roster.length > 6 && `${i + 1}. `}{mini.members[uid]}</span><CharacterArt character={mini.runners?.[uid] || 'amen'} mood="smile" pose={fraction > 0 && current < 100 ? 'run' : 'still'} />
      </div><Flag className="mini-finish" size={19} aria-hidden="true" /></div>
    })}</div>
  </div>
}

export function MiniPanel({ mini, uid, host, revision, blocked, connected, now, send, applied, local = false, pending = false, dismiss, presence, members }:
  { mini?: Mini; uid: string; host: boolean; revision: number; blocked: boolean; connected: boolean; now: number; send: Send; applied?: boolean; local?: boolean; pending?: boolean; dismiss?: () => void; presence?: Record<string, unknown>; members?: Record<string, Member> }) {
  const [kind, setKind] = useState<MiniKind>('roulette')
  const [purpose, setPurpose] = useState<Purpose>('next')
  const [exclude, setExclude] = useState(false)
  const [chooser, setChooser] = useState('')
  const [acknowledged, setAcknowledged] = useState<string>()
  const active = miniBusy(mini, now)
  const repeatExcluded = mini?.kind === 'roulette' && mini.excluded ? true : exclude
  const shown = Boolean(mini && !active && mini.order)
  const actor = !local ? uid : mini?.waiting?.includes(chooser) ? chooser : mini?.waiting?.[0]
  const owner = host || mini?.owner === uid
  const allowed = connected && !pending
  return <section className="panel mini-panel" aria-label="미니게임">
    <div className="section-head"><h2><Dices size={21}/> 미니게임</h2></div>
    <div className="form-grid">
      <label>종목<select value={kind} onChange={e => setKind(e.target.value as MiniKind)}>
        {games.map(game => <option key={game} value={game}>{miniNames[game]}</option>)}
      </select></label>
      <label>목적<select value={purpose} onChange={e => setPurpose(e.target.value as Purpose)}>
        <option value="next">다음 카드 선택자 정하기</option><option value="order">전체 신앙 나눔 순서 정하기</option><option value="presenter">다음 발표자 정하기</option><option value="fun">단순 재미용 게임</option>
      </select></label>
    </div>
    <div className="button-row spaced">
      {kind === 'roulette' && <label><input type="checkbox" checked={exclude} onChange={e => setExclude(e.target.checked)} /> 이미 뽑힌 참여자 제외</label>}
      <button type="button" className="primary" disabled={!allowed || active || blocked}
        onClick={() => send({ kind: 'start', stamp: fresh(), game: kind, purpose, exclude, revision })}><Play size={17}/> 게임 시작</button>
    </div>
    {blocked && <p className="muted">신앙 나눔을 마친 뒤 미니게임을 시작할 수 있어요.</p>}
    {mini && <article className="mini-stage spaced" key={mini.id}>
      <header className="section-head">
        <div className="mini-stage-title"><CharacterArt character={mini.kind === 'dice' ? 'thanks' : mini.kind === 'ladder' ? 'gospel' : mini.kind === 'gift' ? 'word' : 'amen'} pose={shown ? 'wave' : 'peek'} /><div><h3>{miniNames[mini.kind]}</h3><span className="muted">진행 {mini.members[mini.owner]} · {mini.roster.length}명</span></div></div>
        {owner && <button type="button" className="secondary" disabled={!allowed} onClick={() => send({ kind: 'cancel', id: mini.id, stamp: fresh() })}><X size={16}/>{active ? '게임 종료' : '결과 닫기'}</button>}
      </header>
      <p className="mini-comment" role="status">{gameLines[mini.kind][shown ? 1 : 0]}</p>
      {mini.kind === 'roulette' && <Wheel mini={mini} revealed={shown} now={now} members={members}/>}
      {mini.kind === 'ladder' && <Ladder mini={mini} uid={uid} revealed={shown} />}
      {mini.kind === 'race' && <Race mini={mini} now={now} />}
      {local && mini.phase === 'collecting' && <label className="inline-label">플레이할 사람<select value={actor} onChange={e => setChooser(e.target.value)}>
        {mini.waiting?.map(id => <option key={id} value={id}>{mini.members[id]}</option>)}
      </select></label>}
      {mini.kind === 'dice' && <>
        <p className="muted">{mini.wave > 0 && !shown ? '동점인 사람만 다시 굴려요.' : '높은 숫자부터 순서가 정해져요.'}</p>
        <ul className="mini-scores">{mini.roster.map(id => <li key={id}><span>{mini.members[id]}</span>
          <strong className={mini.rolls?.[id]?.length ? 'mini-dice-value' : ''} key={mini.rolls?.[id]?.length || 0}>{mini.rolls?.[id]?.join(' · ') || '대기'}</strong></li>)}</ul>
        {mini.phase === 'collecting' && <button type="button" className="primary" disabled={!allowed || !actor || !mini.waiting?.includes(actor)}
          onClick={() => send({ kind: 'roll', id: mini.id, stamp: fresh(), wave: mini.wave }, actor)}><Dices size={17}/> 주사위 굴리기</button>}
      </>}
      {mini.kind === 'gift' && <div className="mini-gifts">{Array.from({ length: mini.boxCount || mini.roster.length }, (_, index) => {
        const opened = Object.entries(mini.boxes || {}).find(([, value]) => value.index === index)
        return <button key={index} type="button" className={`secondary mini-box${opened ? ' mini-box-open' : ''}`}
          aria-label={opened ? `${index + 1}번 상자 · ${mini.members[opened[0]]} · ${opened[1].rank}순서` : `${index + 1}번 상자`}
          disabled={!allowed || !!opened || !actor || !mini.waiting?.includes(actor)}
          onClick={() => send({ kind: 'gift', id: mini.id, stamp: fresh(), box: index }, actor)}>
          <Gift size={21}/>{opened ? <><strong>{opened[1].rank}순서</strong><small>{mini.members[opened[0]]}</small></> : <strong>{index + 1}</strong>}
        </button>
      })}</div>}
      {!local && owner && mini.phase === 'collecting' && <ul className="mini-scores">
        {mini.waiting?.map(id => <li key={id}><span>{mini.members[id]}</span>
          <button type="button" className="secondary" disabled={!allowed || (!!presence?.[id] && now - (mini.waveSince ?? mini.startsAt) < 30000)}
            onClick={() => send({ kind: 'drop', id: mini.id, target: id, stamp: fresh() })}>대기자 제외</button></li>)}
      </ul>}
      {shown && <div className="mini-result" aria-live="polite">
        <h3>{mini.purpose === 'next' ? '다음 카드 선택자' : mini.purpose === 'presenter' ? '다음 발표자' : '최종 순서'}</h3>
        <ol>{((mini.purpose === 'next' || mini.purpose === 'presenter') ? mini.order?.slice(0, 1) : mini.order)?.map(id => <li key={id}>
          <div className="mini-result-person">{mini.kind === 'roulette' && members?.[id] && <RoomAvatar {...members[id]}/>}<span>{mini.members[id]}</span></div>
        </li>)}</ol>
        {!local && owner && mini.purpose !== 'presenter' && mini.purpose !== 'fun' && <button type="button" className="primary spaced" disabled={!allowed || blocked || applied}
          onClick={() => send({ kind: 'apply', id: mini.id, stamp: fresh() })}>
          <ListOrdered size={17}/>{applied ? '모임에 적용됨' : '이 순서로 진행하기'}
        </button>}
        <div className="button-row spaced">
          <button className="secondary" disabled={!allowed || blocked} onClick={() => send({ kind: 'start', stamp: fresh(), game: mini.kind, purpose: mini.purpose, exclude: repeatExcluded, revision })}>다시 게임하기</button>
          {dismiss && <><button className="secondary" disabled={acknowledged === mini.id} onClick={() => setAcknowledged(mini.id)}>{acknowledged === mini.id ? '결과 확인됨' : '결과만 확인하기'}</button><button className="secondary" onClick={dismiss}>카드 선택 화면으로 돌아가기</button></>}
        </div>
      </div>}
    </article>}
  </section>
}

export function MiniPlayground({ now }: { now: number }) {
  const [names, setNames] = useState('하늘, 바다, 햇살')
  const [mini, setMini] = useState<Mini>()
  const [used, setUsed] = useState<string[]>([])
  const [error, setError] = useState('')
  function send(command: MiniCommand, actor?: string) {
    setError('')
    if (command.kind === 'start') {
      const parsed = names.split(/[,\n]+/).map(name => name.trim()).filter(Boolean)
      if (parsed.length < 1 || parsed.length > 80 || parsed.some(name => !validName(name)) || new Set(parsed).size !== parsed.length) {
        setError('서로 다른 닉네임을 1~80개, 각 20자 이내로 입력해 주세요.')
        return
      }
      const members = Object.fromEntries(parsed.map((name, i) => [String(i), { name, joinedAt: i } satisfies Member]))
      const next = startMini(command, members, '0', Date.now(), Math.random(), used)
      setMini(next)
      if (next?.kind === 'roulette' && command.exclude) setUsed([...(next.excluded ? used : []), ...(next.order || [])])
    } else if (command.kind === 'cancel') setMini(undefined)
    else if (mini && actor) setMini(playMini(mini, command, actor, Date.now(), Math.random()))
  }
  return <>
    <section className="panel spaced"><h1>미니게임</h1>
      <p className="muted">닉네임을 입력해 순서를 정해 보세요. 실제 모임의 참여자는 모임방에서 자동으로 불러옵니다.</p>
      <label className="form">참여 닉네임<textarea value={names} onChange={e => setNames(e.target.value)} placeholder="쉼표 또는 줄바꿈으로 구분" maxLength={1700} /></label>
      {error && <p className="notice" role="alert">{error}</p>}
    </section>
    <div className="spaced"><MiniPanel mini={mini} host uid={mini?.owner || ''} revision={0} blocked={false} connected now={now} send={send} local /></div>
    <AmenMascot event={mini ? miniBusy(mini, now) ? 'miniStart' : 'miniEnd' : 'ready'} token={mini?.id || 'local'} silent={false} />
    <JokePanel />
  </>
}

export function MiniToggle({ open, onClick }: { open: boolean; onClick: () => void }) {
  return <button type="button" className="secondary" aria-expanded={open} onClick={onClick}><Dices size={17}/> 미니게임 <ChevronDown size={15}/></button>
}
