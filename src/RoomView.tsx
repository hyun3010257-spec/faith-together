import { useHiddenPress } from './EasterEggs'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, DoorOpen, Play, QrCode, Signal, Users, WifiOff } from 'lucide-react'
import QRCode from 'qrcode'
import { Cards, Opening, QuestionCard, playChime, useClock } from './ui'
import { Admin, TimerDisplay } from './Admin'
import { advance, applyAction, bank, cards, eligible, reactions, resetRound, roomCards, type Action, type Card, type Member, type Room } from './game'
import { changeRoom, hostInbox, identify, node, remove, serverTimestamp, set, submitAction, trackPresence, watch } from './firebase'

export type Session = { code: string; uid: string; requested?: boolean }
type Presence = Record<string, Record<string, number>>
type ReactionMap = Record<string, { kind: number; at: number }>
type Flags = Record<string, true>

export function RoomView({ session, leave }: { session: Session; leave: () => void }) {
  const { code, uid } = session
  const [partnerNotice, setPartnerNotice] = useState(false)
  const [room, setRoom] = useState<Room>()
  const [admitted, setAdmitted] = useState(false)
  const [membership, setMembership] = useState<Member | null>()
  const [waiting, setWaiting] = useState(true)
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)
  const [presence, setPresence] = useState<Presence>({})
  const [ready, setReady] = useState<Flags>({})
  const [queue, setQueue] = useState<Flags>({})
  const [reactionLog, setReactionLog] = useState<ReactionMap>({})
  const [offset, setOffset] = useState(0)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(false)
  const [selectedNext, setNext] = useState('')
  const [qr, setQr] = useState('')
  const [copy, setCopy] = useState(false)
  const [lastReaction, setLastReaction] = useState(0)
  const [sessionError, setSessionError] = useState('')
  const opened = useRef(false)
  const offline = useRef<Record<string, number>>({})
  const recoveredRevision = useRef<number | undefined>(undefined)
  const lastQuestion = useRef<string | undefined>(undefined)
  const localNow = useClock()
  const now = localNow + offset
  const invite = new URL(location.pathname, location.origin)
  invite.searchParams.set('room', code)
  const inviteUrl = invite.href
  const host = room?.host === uid
  const report = (problem: unknown) => {
    const message = problem instanceof Error ? problem.message : String(problem)
    setError(/permission.denied/i.test(message) ? '이 요청을 실행할 수 없어요. 연결 상태와 현재 차례를 확인해 주세요.' : message)
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setWaiting(false), 18000)
    let stop: (() => void) | undefined
    let cancelled = false
    void identify().then(id => {
      if (cancelled) return
      if (id !== uid) throw new Error('이 브라우저의 입장 정보가 달라졌어요. 다시 입장해 주세요.')
      stop = watch<Member>(`rooms/${code}/members/${uid}`, entry => {
        setMembership(entry)
        if (entry) {
          opened.current = true
          setAdmitted(true)
          localStorage.setItem('faith.room', JSON.stringify({ code, uid }))
        }
      }, problem => setSessionError(problem.message))
    }).catch(problem => { if (!cancelled) setSessionError(String(problem.message || problem)) })
    return () => { cancelled = true; stop?.(); window.clearTimeout(timer) }
  }, [code, uid])

  useEffect(() => {
    if (!admitted || !membership) return
    const subscriptions = [
      watch<Room>(`rooms/${code}`, value => { if (value) setRoom(value) }),
      watch<Presence>(`presence/${code}`, value => setPresence(value || {})),
      watch<Flags>(`ready/${code}`, value => setReady(value || {})),
      watch<Flags>(`queue/${code}`, value => setQueue(value || {})),
      watch<ReactionMap>(`reactions/${code}`, value => setReactionLog(value || {})),
      watch<number>('.info/serverTimeOffset', value => setOffset(value || 0)),
      watch<Action>(`actions/${code}/${uid}`, value => setPending(!!value)),
      trackPresence(code, uid, setConnected, report),
    ]
    return () => subscriptions.forEach(stop => stop())
  }, [admitted, membership?.joinedAt, code, uid])

  useEffect(() => {
    if (host && connected && membership) return hostInbox(code, uid, report)
  }, [host, connected, membership?.joinedAt, code, uid])

  useEffect(() => {
    if (host && room?.game.status !== 'ended') {
      void QRCode.toDataURL(inviteUrl, { width: 224, margin: 2 }).then(setQr).catch(report)
    }
  }, [host, room?.game.status, inviteUrl])

  useEffect(() => {
    const id = room?.game.event?.id || room?.game.question?.id
    if (id && id !== lastQuestion.current) playChime()
    lastQuestion.current = id
  }, [room?.game.event?.id, room?.game.question?.id])
  useEffect(() => setNext(''), [room?.game.rev])
  useEffect(() => {
    if (!connected || !room) return
    for (const id of Object.keys(room.members)) {
      if (presence[id]) delete offline.current[id]
      else offline.current[id] ??= Date.now()
    }
  }, [room?.members, presence, connected])

  useEffect(() => {
    const game = room?.game
    if (!host || !connected || !game?.question || game.status !== 'playing' || game.paused || game.awaiting != null ||
      presence[game.current] || !offline.current[game.current] || localNow - offline.current[game.current] < 20000 ||
      recoveredRevision.current === game.rev) return
    recoveredRevision.current = game.rev
    const seed = Math.random()
    void changeRoom(code, latest => latest.game.rev === game.rev
      ? advance(latest, false, seed, undefined, false)
      : latest).catch(report)
  }, [room, host, connected, code, presence, localNow])

  const discoverPartner = useHiddenPress(undefined, () => {
    if (!connected || !room || room.partnerUnlocked || room.game.status === 'ended') return
    void set(node(`rooms/${code}/partnerUnlocked`), true).catch(report)
  })
  useEffect(() => {
    if (!room?.partnerUnlocked) return
    setPartnerNotice(true)
    const timeout = window.setTimeout(() => setPartnerNotice(false), 6500)
    return () => window.clearTimeout(timeout)
  }, [room?.partnerUnlocked])

  async function run(task: () => Promise<unknown>) {
    if (busy || !connected) return
    setBusy(true)
    setError('')
    try { await task() } catch (problem) { report(problem) }
    finally { setBusy(false) }
  }

  if (sessionError || (opened.current && !membership) || (!membership && (!waiting || (membership === null && !session.requested)))) {
    return <section className="panel narrow"><h1>모임방에 입장할 수 없어요</h1>
      <p>{sessionError || (opened.current ? '모임이 삭제되었거나 참여가 종료되었어요.' : '모임이 잠겼거나 인원이 찼거나, 진행자 화면이 연결되지 않았어요. 진행자에게 확인해 주세요.')}</p>
      <button className="secondary" onClick={leave}>홈으로</button></section>
  }
  if (!room) return <section className="panel narrow"><h1>모임방 연결 중</h1><p className="muted" role="status">진행자 화면이 연결되어 있으면 입장이 완료돼요.</p><button className="secondary" onClick={leave}>홈으로</button></section>

  const { game, members, settings } = room
  const roster = Object.entries(members).sort(([, a], [, b]) => a.joinedAt - b.joinedAt)
  const isMine = uid === game.current
  const openPick = settings.mode === 'open' && game.current === ''
  const hostOnline = !!presence[room.host]
  const available = connected && !busy && (host || hostOnline)
  const canAct = (isMine || openPick) && !game.paused && (!game.event || openPick) && game.awaiting == null
  const upcoming = (game.order || []).filter(id => members[id])
  const manual = settings.mode === 'host' || settings.mode === 'player'
  const choices = upcoming.length ? upcoming : roster.map(([id]) => id)
  const nextLabel = upcoming.length ? members[upcoming[0]].name : roster.length === 1 ? roster[0][1].name : '다음 라운드에서 결정'
  const allowNext = manual && (host || settings.mode === 'player')
  const mustChoose = allowNext && choices.length > 1
  const actionDisabled = !available || pending || !canAct
  const edit = (apply: (latest: Room) => Room) => run(() => changeRoom(code, apply))
  function act(type: Action['type'], card?: Card) {
    if (!room || actionDisabled) return
    const action: Action = { type, rev: room.game.rev, ...(card ? { card } : {}), ...(selectedNext ? { next: selectedNext } : {}) }
    if (host) {
      const seed = Math.random()
      void edit(latest => latest.game.rev === action.rev ? applyAction(latest, uid, action, seed) : latest)
    } else {
      void run(() => submitAction(code, uid, action))
    }
  }
  function respond(kind: number) {
    if (localNow - lastReaction < 2000) return
    setLastReaction(Date.now())
    void run(async () => {
      await set(node(`reactions/${code}/${uid}`), { kind, at: serverTimestamp() })
      if (kind === 5) await set(node(`queue/${code}/${uid}`), true)
    })
  }

  return <>
    <header className="section-head room-heading">
      <div><p className="kicker"><span className={connected ? 'status-dot online' : 'status-dot'} />{connected ? '실시간 모임' : '연결 복구 중'}</p><h1>{game.status === 'ended' ? room.name : <button type="button" className="egg-heading" {...discoverPartner}>{room.name}</button>}</h1></div>
      <div className="button-row"><span className="badge"><Users size={15} /> {roster.length}명</span>
        <button className="secondary" onClick={leave}><DoorOpen size={17} /> 홈</button></div>
    </header>
    {!connected || (!host && !hostOnline) ? <p className="notice" role="status"><WifiOff size={17} />{!connected ? '인터넷 연결이 복구되면 화면이 갱신돼요.' : '진행자가 다시 연결되면 차례를 이어갈 수 있어요.'}</p> : null}
    {error && <p className="notice" role="alert">{error}</p>}
    {partnerNotice && <p className="notice card-partner egg-unlock-notice" role="status">숨겨진 일곱 번째 카드가 발견되었습니다!</p>}
    {game.status === 'lobby' && <>
      <Opening />
      <div className={host ? 'lobby-grid' : 'lobby-grid single'}>
        <section className="panel"><div className="section-head"><h2>대기실</h2><span className="badge">{Object.keys(ready).filter(id => members[id]).length}명 준비</span></div>
          <ul className="roster">{roster.map(([id, member]) => <li key={id}><span className="avatar">{Array.from(member.name)[0]}</span><span className="member-name">{member.name}{id === room.host && <small>진행자</small>}</span><span className="presence"><i className={presence[id] ? 'status-dot online' : 'status-dot'} />{presence[id] ? '접속' : '오프라인'}</span>{ready[id] && <Check size={17} aria-label="준비 완료" />}</li>)}</ul>
          <div className="button-row spaced"><button className="secondary" disabled={!available} onClick={() => void run(() => ready[uid] ? remove(node(`ready/${code}/${uid}`)) : set(node(`ready/${code}/${uid}`), true))}>{ready[uid] ? '준비 취소' : '준비 완료'}</button>
            {host && <button className="primary" disabled={!available} onClick={() => { const seed = Math.random(); void edit(latest => latest.game.status === 'lobby' ? resetRound(latest, seed) : latest) }}><Play size={16} /> 모임 시작</button>}</div>
        </section>
        {host && <section className="panel invite"><div className="section-head"><h2>함께할 지체 초대하기</h2><QrCode size={20} /></div>
          <strong className="code">{code}</strong>{qr && <img className="qr" width="180" height="180" src={qr} alt={`참여 코드 ${code} 모임 QR`} />}
          <input readOnly value={inviteUrl} aria-label="참여 링크" onFocus={event => event.currentTarget.select()} />
          <button className="secondary" onClick={() => { void navigator.clipboard.writeText(inviteUrl).then(() => setCopy(true)).catch(() => setError('참여 링크를 직접 선택해 복사해 주세요.')) }}><Copy size={16} />{copy ? '복사 완료' : '참여 링크 복사'}</button>
        </section>}
      </div>
    </>}
    {game.status === 'playing' && <>
      {game.round === 1 && !game.shared && <Opening />}
      {host && !settings.locked && <details className="panel live-invite"><summary>참여자 초대</summary>
        <strong className="code">{code}</strong>
        {qr && <img className="qr" width="140" height="140" src={qr} alt={`참여 코드 ${code} 모임 QR`} />}
        <input readOnly value={inviteUrl} aria-label="참여 링크" onFocus={event => event.currentTarget.select()} />
      </details>}
      <div className="turnbar">
        <span><strong>라운드 {game.round}</strong><small>{game.shared}번 나눔</small></span>
        <span><small>현재 차례</small><strong>{isMine ? '내 차례' : members[game.current]?.name || (openPick ? '누구나 선택 가능' : '진행자 선택')}</strong></span>
        <span><small>다음 차례</small><strong>{settings.mode === 'open' ? '먼저 고르는 사람' : manual ? (settings.mode === 'host' ? '진행자가 선택' : '현재 참여자가 선택') : nextLabel}</strong></span>
        <TimerDisplay timer={room.timer} offset={offset} />
      </div>
      {game.paused && <p className="notice" role="status">진행자가 모임을 잠시 멈췄어요.</p>}
      {(game.event || game.question) && <QuestionCard key={(game.event || game.question)!.id} question={(game.event || game.question)!} />}
      {game.question && !game.event && <p className="notice" role="status">나눔 진행 중 · 카드 선택자 {members[game.current]?.name} · 질문 변경권 {game.remaining}회</p>}
      {!game.question && (!game.event || openPick) && <>
        {openPick ? <h2 className="spaced">누구나 자유롭게 카드를 선택할 수 있어요!</h2> :
          canAct ? <h2 className="spaced">나누고 싶은 카드 한 장을 골라요</h2> :
          <p className="panel waiting" role="status">{members[game.current]?.name || '진행자'}님의 카드 선택을 기다리고 있어요.</p>}
        <Cards deck={roomCards(room)} onCard={card => act('pick', card)} disabled={actionDisabled} available={card => eligible(room, card).length > 0} />
        {!eligible(room).length && <p className="notice">선택할 질문이 없어요. 다른 난이도를 사용하거나 진행자가 사용 기록을 초기화할 수 있어요.</p>}
      </>}
      {game.awaiting != null && <p className="notice">진행자가 다음 참여자를 고르고 있어요.</p>}
      {canAct && !openPick && <div className="action-line">
        {game.question && <>
          <button className="secondary" disabled={actionDisabled || !game.remaining || !eligible(room, game.question.card).length} onClick={() => act('replace')}>질문 바꾸기</button>
          {!eligible(room, game.question.card).length && <span className="muted">이 카드의 질문이 모두 공개됐어요.</span>}</>}
        {allowNext && <label className="inline-label">다음 참여자<select value={selectedNext} onChange={e => setNext(e.target.value)}><option value="">선택해 주세요</option>{choices.map(id => <option key={id} value={id}>{members[id].name}</option>)}</select></label>}
        <button className="secondary" disabled={actionDisabled} onClick={() => act('pass')}>질문 건너뛰기</button>
        {game.question && <button className="primary" disabled={actionDisabled || (!!mustChoose && !selectedNext)} onClick={() => act('done')}>나눔 완료 및 다음 카드</button>}
      </div>}
      {pending && <p role="status">요청 처리 중…</p>}
      <section className="panel reaction-panel"><h2>마음을 전해요</h2><div className="button-row">{reactions.map((label, i) => <button key={label} className="reaction" disabled={!available || localNow - lastReaction < 2000} onClick={() => respond(i)}>{label}</button>)}</div>
        <div className="reaction-floats" aria-live="polite">{Object.entries(reactionLog).filter(([id, item]) => members[id] && now - item.at >= -1000 && now - item.at < 2300).map(([id, item]) => <span key={`${id}-${item.at}`}>{members[id].name} · {reactions[item.kind]}</span>)}</div></section>
    </>}
    {game.status === 'ended' && <section className="panel closing">
      <span className="tile-icon mint"><Signal size={23} /></span><h2>함께해 주셔서 감사해요</h2>
      <div className="stats"><span><strong>{Object.keys(room.admitted || members).length}</strong>전체 참여 인원</span><span><strong>{game.round}</strong>진행 라운드</span><span><strong>{game.shared}</strong>나눈 질문</span></div>
      <p>사용한 카드 · {Object.keys(game.usedCards || {}).map(card => cards[card as Card][0]).join(', ') || '아직 없어요'}</p>
      <blockquote className="verse"><div><p>“항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라 이것이 그리스도 예수 안에서 너희를 향하신 하나님의 뜻이니라.”</p><cite>데살로니가전서 5장 16~18절</cite></div></blockquote>
      <p>오늘의 나눔이 서로를 향한 기도가 되고, 우리의 삶이 복음을 전하는 통로가 되기를 소망합니다.</p>
    </section>}
    {host && <Admin code={code} room={room} queue={queue} presence={presence} bank={bank(room)} now={now} disabled={!available}
      offlineFor={id => offline.current[id] ? localNow - offline.current[id] : 0} edit={edit} run={run} leave={leave} />}
  </>
}

