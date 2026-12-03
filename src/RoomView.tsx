import { RoomAmen } from './RoomAmen'
import { RoomNickname } from './RoomNickname'
import { RoomProfileSettings } from './RoomProfileSettings'
import type { RoomBackground, RoomCharacter } from './room-profile'
import { RoomActivities } from './RoomActivities'
import { MealRoulette } from './MealRoulette'
import { RoomAvatar } from './RoomAppearance'
import { RoomJoinNotice } from './RoomJoinNotice'
import { JokePanel } from './Amen'
import { BalanceDialog } from './BalanceDialog'
import { nextBalanceRound } from './balance-game'
import { MiniPanel, MiniToggle } from './MiniGames'
import { miniBusy, type MiniCommand } from './mini-game'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, DoorOpen, Play, QrCode, Settings, Signal, Sparkles, Users, Waves, WifiOff } from 'lucide-react'
import QRCode from 'qrcode'
import { SharingBoard, TurnDialog, useRollPhase } from './SharingBoard'
import { WeeklyPractice } from './WeeklyPractice'
import { boardById, topics, type Topic } from './sharing-board'
import { Opening, QuestionCard, playChime, useClock } from './ui'
import { Admin, TimerDisplay } from './Admin'
import { advance, applyAction, bank, boardOptions, cards, eligible, invitedSpeakers, reactions, resetRound, speakerCandidates, speakerPool, type Action, type Card, type Member, type Room } from './game'
import { changeBalanceRound, changeFirstMeeting, changeRoom, hostInbox, identify, node, remove, saveRoomProfile, serverTimestamp, set, spinMealRoulette, submitAction, trackPresence, watch } from './firebase'

export type Session = { code: string; uid: string; requested?: boolean }
type Presence = Record<string, Record<string, number>>
type ReactionMap = Record<string, { kind: number; at: number; text?: string }>
type Flags = Record<string, true>

export function RoomView({ session, leave, background, setAppearance }: {
  session: Session; leave: () => void; background: RoomBackground
  setAppearance: (character: RoomCharacter, background: RoomBackground) => void
}) {
  const { code, uid } = session
  const [partnerNotice, setPartnerNotice] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [miniVisible, setMiniVisible] = useState(false)
  const [miniPending, setMiniPending] = useState(false)
  const [dismissedMini, setDismissedMini] = useState<string>()
  const [dismissedQuestion, setDismissedQuestion] = useState<string>()
  const balanceDismissalKey = `faith.balance.dismissed.${code}`
  const [dismissedBalance, setDismissedBalance] = useState(() => sessionStorage.getItem(balanceDismissalKey))
  const [balancePending, setBalancePending] = useState(false)
  const startingBalance = useRef(false)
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
  const clockOffset = useRef(0)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(false)
  const [selectedNext, setNext] = useState('')
  const [qr, setQr] = useState('')
  const [copy, setCopy] = useState(false)
  const [lastReaction, setLastReaction] = useState(0)
  const [reactionText, setReactionText] = useState('')
  const [sessionError, setSessionError] = useState('')
  const opened = useRef(false)
  const offline = useRef<Record<string, number>>({})
  const recoveredRevision = useRef<number | undefined>(undefined)
  const lastQuestion = useRef<string | undefined>(undefined)
  const localNow = useClock()
  const now = localNow + offset
  const phase = useRollPhase(room?.game.roll, offset)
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
      watch<number>('.info/serverTimeOffset', value => { clockOffset.current = value || 0; setOffset(clockOffset.current) }),
      watch<Action>(`actions/${code}/${uid}`, value => setPending(!!value)),
      watch<MiniCommand>(`miniRequests/${code}/${uid}`, action => setMiniPending(!!action)),
      trackPresence(code, uid, setConnected, report),
    ]
    return () => subscriptions.forEach(stop => stop())
  }, [admitted, membership?.joinedAt, code, uid])

  useEffect(() => {
    if (host && connected && membership) return hostInbox(code, uid, report, () => Date.now() + clockOffset.current)
  }, [host, connected, membership?.joinedAt, code, uid])

  useEffect(() => {
    if (host && room?.game.status !== 'ended') {
      void QRCode.toDataURL(inviteUrl, { width: 224, margin: 2 }).then(setQr).catch(report)
    }
  }, [host, room?.game.status, inviteUrl])

  useEffect(() => {
    const id = room?.game.event?.id || room?.game.question?.id
    if (phase !== 'revealed') return
    if (id && id !== lastQuestion.current) playChime()
    lastQuestion.current = id
  }, [room?.game.event?.id, room?.game.question?.id, phase])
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

  function discoverPartner() {
    if (!connected || !room || room.partnerUnlocked || room.game.status === 'ended') return
    void set(node(`rooms/${code}/partnerUnlocked`), true).catch(report)
  }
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

  const { game, members, settings, mini } = room
  const displayMini = mini && { ...mini, members: Object.fromEntries(Object.entries(mini.members)
    .map(([id, name]) => [id, members[id]?.name ?? name])) }
  const balance = room.balance
  const balanceVisible = !!balance?.open && !!balance.voters && balance.id !== dismissedBalance && game.status !== 'ended'
  const miniActive = miniBusy(mini, now)
  const miniBlocked = !!(game.question || game.event || game.paused || game.reflectionUntil || game.awaiting != null)
  const roster = Object.entries(members).sort(([, a], [, b]) => a.joinedAt - b.joinedAt)
  const isMine = uid === game.current
  const openPick = settings.mode === 'open' && game.current === ''
  const hostOnline = !!presence[room.host]
  const available = connected && !busy && (host || hostOnline)
  const canAct = !miniActive && (isMine || openPick) && !game.paused && !game.reflectionUntil && (!game.event || openPick) && game.awaiting == null
  const upcoming = (game.order || []).filter(id => members[id])
  const manual = settings.mode === 'host' || settings.mode === 'player'
  const choices = upcoming.length ? upcoming : roster.map(([id]) => id)
  const nextLabel = game.planned?.[0] && members[game.planned[0]] ? members[game.planned[0]].name : upcoming.length ? members[upcoming[0]].name : roster.length === 1 ? roster[0][1].name : '다음 라운드에서 결정'
  const allowNext = manual && (host || settings.mode === 'player')
  const mustChoose = allowNext && choices.length > 1
  const selectedCell = game.question && boardById.get(game.question.id)
  const boardRemaining = boardOptions(room).length
  const replacements = selectedCell ? boardOptions(room, selectedCell.card).length : game.question ? eligible(room, game.question.card).length : 0
  const invited = invitedSpeakers(game)
  const nominated = selectedCell ? invited.filter(id => game.nominated?.[id] && members[id]) : []
  const nominationNotice = <div className="board-nominations" role="status" aria-live="polite">
    {nominated.map(id => <p className="notice" key={id}><strong>{members[id].name} 님이 답할 사람으로 지목됐어요.</strong>
      {id === uid && <span>준비되면 편하게 나눠 주세요.</span>}
    </p>)}
  </div>
  const selfSelected = !!game.invited?.includes(game.current)
  const onlineIds = roster.filter(([id]) => presence[id]).map(([id]) => id)
  const willing = Object.keys(queue)
  const candidates = speakerPool(game, onlineIds, willing)
  const nominees = isMine ? speakerCandidates(game, onlineIds, willing).map(id => ({ id, name: members[id].name })) : []
  const progress = `나눔 완료 ${roster.filter(([id]) => game.spoken?.[id]).length} / ${roster.length}명`
  const showQuestion = !balanceVisible && phase === 'revealed' && !!selectedCell && (isMine || dismissedQuestion !== selectedCell.question.id)
  const actionDisabled = phase !== 'revealed' || !available || pending || !canAct
  const edit = (apply: (latest: Room) => Room) => run(() => changeRoom(code, apply))
  function act(type: Action['type'], card?: Card, inviteId?: string) {
    if (!room || actionDisabled) return
    if (type === 'roll' || type === 'replace') setDismissedQuestion(undefined)
    const action: Action = { type, rev: room.game.rev, ...(card ? { card } : {}), ...(inviteId || selectedNext ? { next: inviteId || selectedNext } : {}) }
    if (host) {
      const seed = Math.random()
      const at = Date.now() + clockOffset.current
      void edit(latest => latest.game.rev === action.rev ? applyAction(latest, uid, action, seed, Object.keys(presence), at, Object.keys(queue)) : latest)
    } else {
      void run(() => submitAction(code, uid, action))
    }
  }
  const rejoin = game.skipped?.[uid] && (queue[uid] ? <p role="status">이름 룰렛에 다시 참여했어요.</p> :
    <button type="button" className="secondary" disabled={!available}
      onClick={() => void run(() => set(node(`queue/${code}/${uid}`), true))}>이름 룰렛에 다시 참여</button>)
  function toggleReflection() {
    if (!host) return
    const at = Date.now() + clockOffset.current
    void edit(latest => {
      const game = latest.game
      if (game.status !== 'playing' || game.question || game.event || game.awaiting != null || miniBusy(latest.mini, at)) return latest
      return { ...latest, game: { ...game, reflectionUntil: game.reflectionUntil ? undefined : at + 60000, rev: game.rev + 1 } }
    })
  }
  async function startBalance() {
    if (!connected || startingBalance.current || game.status === 'ended') return
    startingBalance.current = true
    setBalancePending(true)
    setError('')
    try {
      const voters: Record<string, true> = { [uid]: true }
      for (const id of Object.keys(presence)) {
        if (members[id]) voters[id] = true
      }
      const next = nextBalanceRound(balance, crypto.randomUUID(), Math.random(), voters)
      await changeBalanceRound(code, balance?.id, next)
    } catch (problem) {
      report(problem)
    } finally {
      startingBalance.current = false
      setBalancePending(false)
    }
  }
  function openBalance() {
    if (balance?.open && balance.voters) {
      sessionStorage.removeItem(balanceDismissalKey)
      setDismissedBalance(null)
    } else void startBalance()
  }
  function dismissBalance() {
    if (!balance) return
    sessionStorage.setItem(balanceDismissalKey, balance.id)
    setDismissedBalance(balance.id)
  }
  function respond(kind: number) {
    const text = kind === reactions.length ? reactionText.trim() : undefined
    if (Date.now() - lastReaction < 2000 || (kind === reactions.length && !text)) return
    setLastReaction(Date.now())
    void run(async () => {
      await set(node(`reactions/${code}/${uid}`), { kind, at: serverTimestamp(), ...(text ? { text } : {}) })
      if (text) setReactionText(current => current.trim() === text ? '' : current)
      if (kind === 5) await set(node(`queue/${code}/${uid}`), true)
    })
  }

  const reactionDisabled = !available || busy || localNow - lastReaction < 2000
  const reactionPanel = <section className="panel reaction-panel"><h2>마음을 전해요</h2>
    <div className="button-row">{reactions.map((label, i) => <button key={label} type="button" className="reaction" disabled={reactionDisabled} onClick={() => respond(i)}>{label}</button>)}</div>
    <form className="room-reaction-form" onSubmit={event => { event.preventDefault(); respond(reactions.length) }}>
      <label>직접 쓰기<input maxLength={80} value={reactionText} onChange={event => setReactionText(event.target.value)} placeholder="예: 나눠줘서 고마워요"/></label>
      <button type="submit" className="secondary" disabled={reactionDisabled || !reactionText.trim()}>마음 보내기</button>
    </form>
    <div className="reaction-floats" aria-live="polite">{Object.entries(reactionLog).filter(([id, item]) => members[id] && now - item.at >= -1000 && now - item.at < 6000).map(([id, item]) => <div className="reaction-message" key={`${id}-${item.at}`}>
      <RoomAvatar {...members[id]}/><span><strong>{members[id].name}</strong> · {item.text ?? reactions[item.kind]}</span>
    </div>)}</div>
  </section>

  return <>
    <header className="section-head room-heading">
      <div><p className="kicker"><span className={connected ? 'status-dot online' : 'status-dot'} />{connected ? '실시간 모임' : '연결 복구 중'}</p><h1>{room.name}{!room.partnerUnlocked && game.status !== 'ended' && <button type="button" className="egg-room-gold" aria-label="작은 빛" onClick={discoverPartner}><Sparkles size={16}/></button>}</h1></div>
      <div className="button-row">{game.status !== 'ended' && <><MiniToggle open={miniVisible || miniActive || (!!mini && mini.id !== dismissedMini)} onClick={() => {if (mini) setDismissedMini(mini.id); setMiniVisible(!miniVisible)}} />
        <button type="button" className="secondary" disabled={!connected || balancePending} onClick={openBalance}><Waves size={17}/> 밸런스 게임</button></>}<span className="badge"><Users size={15} /> {roster.length}명</span>
        <button className="secondary" onClick={leave}><DoorOpen size={17} /> 홈</button></div>
    </header>
    {game.status !== 'ended' && members[uid] && <div className="room-self">
      <RoomAvatar {...members[uid]}/>
      <strong>{members[uid].name}</strong>
      <RoomNickname name={members[uid].name} connected={connected}
        save={name => set(node(`rooms/${code}/members/${uid}/name`), name)}/>
      <button type="button" className="secondary" onClick={() => setProfileOpen(true)}><Settings size={16}/> 내 화면 설정</button>
      {host && <RoomNickname roomName name={room.name} connected={connected}
        save={name => changeRoom(code, latest => latest.game.status === 'ended' ? latest : { ...latest, name })}/>}
    </div>}
    {profileOpen && game.status !== 'ended' && members[uid] && <RoomProfileSettings character={members[uid].character} photo={members[uid].photo}
      background={background} connected={connected} close={() => setProfileOpen(false)} save={async (character, color, photo) => {
        await saveRoomProfile(code, uid, members[uid], character, photo)
        setAppearance(character, color)
      }}/>}
    {balanceVisible && balance && <BalanceDialog code={code} uid={uid} round={balance} members={members} online={connected}
      nextDisabled={balancePending} next={() => void startBalance()} close={dismissBalance} nominationNotice={nominationNotice}/>}
    {!connected || (!host && !hostOnline) ? <p className="notice" role="status"><WifiOff size={17} />{!connected ? '인터넷 연결이 복구되면 화면이 갱신돼요.' : '진행자가 다시 연결되면 차례를 이어갈 수 있어요.'}</p> : null}
    {error && <p className="notice" role="alert">{error}</p>}
    {partnerNotice && <p className="notice card-partner egg-unlock-notice" role="status">숨겨진 일곱 번째 카드가 발견되었습니다!</p>}
    {game.status !== 'ended' && (miniActive || miniVisible || (mini && mini.id !== dismissedMini)) && <MiniPanel mini={displayMini} uid={uid} host={host}
      blocked={miniBlocked} presence={presence} members={members} revision={game.rev} connected={available} now={now} pending={miniPending}
      applied={!!mini && room.miniApplied === mini.id} dismiss={() => { setMiniVisible(false); setDismissedMini(mini?.id) }}
      send={command => {
        if (command.kind === 'start') setMiniVisible(true)
        void run(() => set(node(`miniRequests/${code}/${uid}`), command))
      }} />}
    <RoomAmen room={room} uid={uid} miniActive={miniActive} />
    {!!game.plannedOrder?.length && <section className="panel spaced" aria-label="정해진 나눔 순서"><h2>정해진 나눔 순서</h2><ol className="mini-turn-order">
      {game.plannedOrder.filter(id => members[id]).map(id => <li key={id}>{members[id].name}{game.plannedDone?.[id] === 'done' ? ' · 나눔 완료' : game.plannedDone?.[id] === 'pass' ? ' · 건너뜀' : id === game.current ? ' · 현재' : id === game.planned?.[0] ? ' · 다음' : ' · 대기'}</li>)}
    </ol></section>}
    {game.status === 'lobby' && <>
      <Opening />
      <div className={host ? 'lobby-grid' : 'lobby-grid single'}>
        <section className="panel"><div className="section-head"><h2>대기실</h2><span className="badge">{Object.keys(ready).filter(id => members[id]).length}명 준비</span></div>
          <ul className="roster">{roster.map(([id, member]) => <li key={id}><RoomAvatar {...member}/><span className="member-name">{member.name}{id === room.host && <small>진행자</small>}</span><span className="presence"><i className={presence[id] ? 'status-dot online' : 'status-dot'} />{presence[id] ? '접속' : '오프라인'}</span>{ready[id] && <Check size={17} aria-label="준비 완료" />}</li>)}</ul>
          <div className="button-row spaced"><button className="secondary" disabled={!available} onClick={() => void run(() => ready[uid] ? remove(node(`ready/${code}/${uid}`)) : set(node(`ready/${code}/${uid}`), true))}>{ready[uid] ? '준비 취소' : '준비 완료'}</button>
            {host && <button className="primary" disabled={!available || miniActive} onClick={() => { const seed = Math.random(); void edit(latest => latest.game.status === 'lobby' && !miniBusy(latest.mini) ? resetRound(latest, seed) : latest) }}><Play size={16} /> 모임 시작</button>}</div>
        </section>
        {host && <section className="panel invite"><div className="section-head"><h2>함께할 지체 초대하기</h2><QrCode size={20} /></div>
          <strong className="code">{code}</strong>{qr && <img className="qr" width="180" height="180" src={qr} alt={`참여 코드 ${code} 모임 QR`} />}
          <input readOnly value={inviteUrl} aria-label="참여 링크" onFocus={event => event.currentTarget.select()} />
          <button className="secondary" onClick={() => { void navigator.clipboard.writeText(inviteUrl).then(() => setCopy(true)).catch(() => setError('참여 링크를 직접 선택해 복사해 주세요.')) }}><Copy size={16} />{copy ? '복사 완료' : '참여 링크 복사'}</button>
        </section>}
      </div>
      <SharingBoard phase="revealed" time={now} used={game.used} remaining={boardRemaining}
        rollHint={host ? '모임 시작을 누르면 이 방에서 주사위를 굴릴 수 있어요.' : '진행자가 모임을 시작하면 이 방에서 주사위를 굴릴 수 있어요.'}/>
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
        <span><small>다음 차례</small><strong>{settings.mode === 'open' && !game.planned?.length ? '먼저 굴리는 사람' : manual ? (settings.mode === 'host' ? '진행자가 선택' : '현재 참여자가 선택') : nextLabel}</strong></span>
        <TimerDisplay timer={room.timer} offset={offset} />
      </div>
      {game.paused && <p className="notice" role="status">진행자가 모임을 잠시 멈췄어요.</p>}
      <SharingBoard phase={phase} roll={game.roll} time={now} selected={selectedCell || undefined} used={game.used} remaining={boardRemaining}
        onRoll={() => act('roll')} disabled={actionDisabled || !!game.question || miniActive} />
      {!showQuestion && !balanceVisible && <div className="board-nominations-floating">{nominationNotice}</div>}
      <div className="button-row spaced"><strong>{progress}</strong>{!showQuestion && rejoin}
        {host && !game.reflectionUntil && <button type="button" className="secondary"
          disabled={!available || miniActive || !!game.question || !!game.event || game.awaiting != null} onClick={toggleReflection}>마무리</button>}
      </div>
      {game.reflectionUntil ? <section className="panel spaced reflection-panel" aria-labelledby="reflection-heading">
        <div className="section-head"><h2 id="reflection-heading">마무리 1분</h2>
          <strong role="timer" aria-label="마무리 남은 시간">{Math.max(0, Math.ceil((game.reflectionUntil - now) / 1000))}초</strong></div>
        <ul><li>오늘 기억에 남은 한마디는 뭐예요?</li><li>이번 주에 해 보고 싶은 작은 실천은 뭐예요?</li></ul>
        <p>{host ? '셀원들과 이야기한 뒤 이번 주에 함께 할 실천을 저장해 주세요.' : '셀원들과 무엇을 실천할지 이야기해 보세요. 진행자가 정한 내용을 저장하면 모두에게 보여요.'}</p>
        <WeeklyPractice key={room.weeklyPractice} saved={room.weeklyPractice} disabled={!available}
          onSave={host ? practice => void edit(latest => latest.game.status === 'playing' && latest.game.reflectionUntil
            ? { ...latest, weeklyPractice: practice } : latest) : undefined}/>
        {host && <button type="button" className="secondary spaced" disabled={!available} onClick={toggleReflection}>마무리 닫기</button>}
      </section> : room.weeklyPractice && <WeeklyPractice saved={room.weeklyPractice}/>}
      {!game.question && openPick && !miniActive && !game.reflectionUntil && <p className="muted">자유 참여 모드에서는 누구나 주사위를 굴릴 수 있어요.</p>}
      {!game.question && room.partnerUnlocked && <button type="button" className="secondary" onClick={() => act('pick', 'partner')} disabled={actionDisabled || !eligible(room, 'partner').length}><Sparkles size={16}/> 동역 질문 열기</button>}
      {game.question && <p className="notice" role="status">현재 차례 · {members[game.current]?.name} · 질문 변경권 {game.remaining}회</p>}
      {game.question && !selectedCell && <QuestionCard question={game.question}/>}
      {phase === 'revealed' && selectedCell && !showQuestion && <button className="secondary" onClick={() => setDismissedQuestion(undefined)}>이번 질문 다시 보기</button>}
      {showQuestion && selectedCell && <TurnDialog key={selectedCell.question.id} cell={selectedCell} text={game.question?.text}
        nominationNotice={nominationNotice}
        openBalance={connected && !balancePending ? openBalance : undefined}
        dismiss={isMine ? undefined : () => setDismissedQuestion(selectedCell.question.id)} candidates={candidates.map(id => ({ ...members[id], id }))} progress={progress}
        winners={invited.map(id => ({ ...members[id], id, name: members[id]?.name || '연결이 끊긴 참여자' }))}
        onSpin={isMine ? () => act('spin') : undefined}
        spinDisabled={actionDisabled}
        needsNomination={isMine && selfSelected}
        nominees={nominees}
        onNominate={isMine ? id => act('invite', undefined, id) : undefined}>
        {rejoin}
        {canAct && isMine && <div className="button-row board-turn-buttons">
          <button className="secondary" disabled={actionDisabled || !game.remaining || !replacements} onClick={() => act('replace')}>질문 바꾸기</button>
          <button className="secondary" disabled={actionDisabled} onClick={() => act('pass')}>PASS · 질문 건너뛰기</button>
          {allowNext && <label className="inline-label">다음 참여자<select value={selectedNext} onChange={event => setNext(event.target.value)}><option value="">선택해 주세요</option>{choices.map(id => <option key={id} value={id}>{members[id].name}</option>)}</select></label>}
          <button className="primary" disabled={actionDisabled || (mustChoose && !selectedNext)} onClick={() => act('done')}>나눔 완료 · 다음 차례</button>
        </div>}
        {reactionPanel}
      </TurnDialog>}
      {game.awaiting != null && <p className="notice">진행자가 다음 참여자를 고르고 있어요.</p>}
      {!selectedCell && canAct && !openPick && <div className="action-line">
        {game.question && <>
          <button className="secondary" disabled={actionDisabled || !game.remaining || !replacements} onClick={() => act('replace')}>질문 바꾸기</button>
          {!replacements && <span className="muted">이 주제에서 열 수 있는 질문을 모두 나눴어요.</span>}</>}
        {allowNext && <label className="inline-label">다음 참여자<select value={selectedNext} onChange={e => setNext(e.target.value)}><option value="">선택해 주세요</option>{choices.map(id => <option key={id} value={id}>{members[id].name}</option>)}</select></label>}
        <button className="secondary" disabled={actionDisabled} onClick={() => act('pass')}>PASS · 질문 건너뛰기</button>
        {game.question && <button className="primary" disabled={actionDisabled || (!!mustChoose && !selectedNext)} onClick={() => act('done')}>나눔 완료 · 다음 차례</button>}
      </div>}
      {pending && <p role="status">요청 처리 중…</p>}
      {!showQuestion && reactionPanel}
    </>}
    {game.status === 'ended' && <section className="panel closing">
      <span className="tile-icon mint"><Signal size={23} /></span><h2>함께해 주셔서 감사해요</h2>
      <div className="stats"><span><strong>{Object.keys(room.admitted || members).length}</strong>전체 참여 인원</span><span><strong>{game.round}</strong>진행 라운드</span><span><strong>{game.shared}</strong>나눈 질문</span></div>
      <p>나눈 주제 · {Object.keys(game.usedCards || {}).map(card => topics[card as Topic]?.title || cards[card as Card][0]).join(', ') || '아직 없어요'}</p>
      <blockquote className="verse"><div><p>“항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라 이것이 그리스도 예수 안에서 너희를 향하신 하나님의 뜻이니라.”</p><cite>데살로니가전서 5장 16~18절</cite></div></blockquote>
      {room.weeklyPractice && <WeeklyPractice saved={room.weeklyPractice}/>}
      <p>오늘의 나눔이 서로를 향한 기도가 되고, 우리의 삶이 복음을 전하는 통로가 되기를 소망합니다.</p>
    </section>}
    {game.status !== 'ended' && <section className="room-extras" aria-labelledby="room-extras-title">
      <h2 id="room-extras-title">함께하는 활동</h2>
      <RoomActivities round={room.firstMeeting} disabled={!connected || miniBlocked || miniActive}
        change={activity => changeFirstMeeting(code, room.firstMeeting?.revision ?? 0, activity)}/>
      <MealRoulette plan={room.mealRoulette} roomName={room.name} offset={offset} connected={connected}
        roll={(mode, candidates) => spinMealRoulette(code, mode, room.mealRoulette?.[mode]?.revision ?? 0, candidates)}
        saveDate={date => set(node(`rooms/${code}/mealRoulette/date`), date)}
        saveLocation={location => set(node(`rooms/${code}/mealRoulette/location`), location || null)}
        addSuggestion={(id, name) => set(node(`rooms/${code}/mealRoulette/suggestions/${id}`), name)}/>
    </section>}
    {host && <Admin code={code} room={room} queue={queue} presence={presence} bank={bank(room, true)} now={now} disabled={!available}
      offlineFor={id => offline.current[id] ? localNow - offline.current[id] : 0} edit={edit} run={run} leave={leave} />}
    {game.status !== 'ended' && <JokePanel showRapTrack suspended={!!(game.question || game.event || game.reflectionUntil || game.paused)}/>}
    {game.status !== 'ended' && <RoomJoinNotice members={members} uid={uid}/>}
  </>
}
