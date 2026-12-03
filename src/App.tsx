import { AmenMascot, MascotMessage, amenEnabled, setAmenEnabled } from './Amen'
import { CharacterArt } from './Characters'
import { MiniPlayground } from './MiniGames'
import { useEffect, useState, type FormEvent } from 'react'
import { BookOpen, CircleHelp, Gamepad2, Wheat, Cloud, Flower2, Dices, Moon, Plus, ScanLine, Settings, Sparkles, Sun } from 'lucide-react'
import { Cards, CardIcon, QuestionCard, audioPreferences, cellVerse, cellVerseReference, playChime, setBackground, useClock } from './ui'
import { defaults, levels, validName, type Card, type Level, type Question } from './game'
import { codePattern, configured, createRoom, identify, requestJoin } from './firebase'
import { RoomView, type Session } from './RoomView'
import { RoomAppearance } from './RoomAppearance'
import { isRoomCharacter, roomBackgroundIds, roomBackgrounds, type RoomBackground, type RoomCharacter } from './room-profile'
import { HiddenFish, HomeEggDialog, MustardSeed, useHomeEggs } from './EasterEggs'

import { HomeSharingBoard } from './SharingBoard'

type Page = 'home' | 'create' | 'join' | 'help' | 'board' | 'practice' | 'settings' | 'mini'
const initialCode = new URLSearchParams(location.search).get('room')?.toUpperCase() || ''
function storedRoom(): Session | undefined {
  try { return JSON.parse(localStorage.getItem('faith.room') || 'null') ?? undefined } catch { return undefined }
}
export function App() {
  const [page, setPage] = useState<Page>(codePattern.test(initialCode) ? 'join' : 'home')
  const [session, setSession] = useState<Session | undefined>(() => {
    const stored = storedRoom()
    return configured && stored && codePattern.test(stored.code) && (!initialCode || stored.code === initialCode) ? stored : undefined
  })
  const [dark, setDark] = useState(() => localStorage.getItem('faith.theme') === 'dark')
  const [audio, setAudio] = useState(() => ({ ...audioPreferences(), music: false }))
  const [formCode, setCode] = useState(initialCode)
  const [nickname, setNickname] = useState('')
  const [photo, setPhoto] = useState<string | null>()
  const [photoBusy, setPhotoBusy] = useState(false)
  const [character, setCharacter] = useState<RoomCharacter>(() => {
    const saved = localStorage.getItem('faith.room.character')
    return isRoomCharacter(saved) ? saved : 'amen'
  })
  const [background, setBackgroundColor] = useState<RoomBackground>(() =>
    roomBackgroundIds.find(id => id === localStorage.getItem('faith.room.background')) ?? 'cream')
  const [roomName, setRoomName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [level, setLevel] = useState<Level | 'all'>('all')
  const [practice, setPractice] = useState<Question>()
  const [seen, setSeen] = useState<string[]>([])
  useEffect(() => {
    document.documentElement.toggleAttribute('data-dark', dark)
    localStorage.setItem('faith.theme', dark ? 'dark' : 'light')
  }, [dark])
  useEffect(() => {
    document.documentElement.style.setProperty('--room-bg', roomBackgrounds[background][dark ? 'dark' : 'light'])
    localStorage.setItem('faith.room.background', background)
  }, [background, dark])
  function go(target: Page) {
    setError('')
    setPage(target)
    window.scrollTo(0, 0)
  }
  function exit() {
    localStorage.removeItem('faith.room')
    history.replaceState({}, '', location.pathname)
    setSession(undefined)
    setPhoto(undefined)
    go('home')
  }
  async function enter(event: FormEvent) {
    event.preventDefault()
    if (busy || photoBusy) return
    setError('')
    setBusy(true)
    try {
      let next: Session
      if (page === 'create') next = await createRoom(roomName, nickname, character, photo ?? undefined)
      else {
        if (!codePattern.test(formCode) || !validName(nickname)) throw new Error('참여 코드 6자리와 닉네임을 확인해 주세요.')
        const uid = await identify()
        await requestJoin(formCode, uid, nickname, character, photo)
        next = { code: formCode, uid, requested: true }
      }
      localStorage.setItem('faith.room', JSON.stringify(next))
      localStorage.setItem('faith.room.character', character)
      setSession(next)
    } catch (e) {
      setError(/permission.denied/i.test(String(e)) ? '입장할 수 없어요. 코드와 모임방의 입장 상태를 확인해 주세요.' : e instanceof Error ? e.message : '다시 시도해 주세요.')
    } finally { setBusy(false) }
  }
  function draw(card: Card) {
    const options = defaults.filter(q => q.card === card && !q.special && (level === 'all' || q.level === level) && !seen.includes(q.id))
    if (!options.length) return
    const next = options[Math.floor(Math.random() * options.length)]
    setSeen([...seen, next.id])
    setPractice(next)
    playChime()
  }
  function audioChange(key: 'effects' | 'music', value: boolean) {
    const next = { ...audio, [key]: value }
    localStorage.setItem('faith.audio', JSON.stringify(next))
    setAudio(next)
    if (key === 'music') setBackground(value)
    else if (value) playChime()
  }
  const home = !session && page === 'home'
  const eggs = useHomeEggs(home)
  const [showAmen, setShowAmen] = useState(amenEnabled)
  return <>
    <header className="topbar"><div className="shell topbar-inner">
      <button className="brand" onClick={() => { if (home) eggs.ambient('logo'); else if (!session) go('home') }} aria-label="홈">
        <span className="brand-mark"><Wheat size={20} strokeWidth={1.7} /></span><span>우리, 믿음으로 잇다</span>
      </button>
      <div className="top-actions">
        {!session && <button className="plain help-link" onClick={() => go('help')}><CircleHelp size={17} /> 게임 방법</button>}
        <button className="icon-button" onClick={() => setDark(!dark)} aria-label={dark ? '라이트 모드' : '다크 모드'}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
      </div>
    </div></header>
    <main className={home ? "shell main home-flow" : "shell main"} onClick={e => {
      if (home && e.target instanceof Element && !e.target.closest('button,a,input,select,textarea,summary')) eggs.ambient('empty')
    }}>
      {session ? <RoomView key={session.code} session={session} leave={exit} background={background}
        setAppearance={(avatar, color) => {
          setCharacter(avatar)
          setBackgroundColor(color)
          localStorage.setItem('faith.room.character', avatar)
        }}/> : page === 'home' ? <>
        <section className="hero">
          <div className="hero-content"><div className="hero-label"><button type="button" className="egg-text" aria-label="작은 반짝임" onClick={() => eggs.hidden('verse')}><Sparkles size={15}/></button> <button className="egg-text" onClick={() => eggs.hidden('faith')}>FAITH</button><button className="egg-text" onClick={() => eggs.hidden('together')}>TOGETHER</button></div>
            <h1>
              <button type="button" className="egg-heading" onClick={() => eggs.word('we')}>우리</button>,{' '}
              <button type="button" className="egg-heading" onClick={() => eggs.word('faith')}>믿음</button>으로<br />
              <em><button type="button" className="egg-heading" onClick={() => eggs.word('join')}>잇다</button><span>.</span></em>
            </h1>
            <p><button type="button" className="egg-text" onClick={() => eggs.hidden('subtitle')}>서로를 알아가고, 함께 복음을 향해</button></p>
            <div className="hero-actions"><button className="primary" onClick={() => go('create')}><Plus size={19} /> 모임방 만들기</button>
              <button className="light-button" onClick={() => go('join')}><ScanLine size={19} /> 모임방 참여하기</button></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="orbit orbit-wide" /><span className="orbit orbit-tight" />
            <span className="art-star star-one">✦</span><span className="art-star star-two">✧</span><span className="art-star star-three">✧</span>
            <div className="art-card art-left"><BookOpen size={55} strokeWidth={1.15} /></div>
            <div className="art-card art-right"><CardIcon card="prayer" size={54} /></div>
            <div className="art-card art-front"><span className="art-line">FAITH TOGETHER</span><span className="art-flower"><CardIcon card="grateful" size={53} /></span><strong>감사</strong><span className="art-dot">✦</span></div>
          </div>
          <button type="button" className="egg-peeking" aria-label="빼꼼 나온 친구" onClick={() => eggs.hidden('peek')}><CharacterArt character="amen" /></button>
          <HiddenFish onDiscover={() => eggs.open('fish')} />
          <button type="button" className="egg-ornament egg-cloud" aria-label="작은 구름" onClick={() => eggs.open('prayer')}><Cloud size={17}/></button>
          <button type="button" className="egg-ornament egg-gold" aria-label="작은 빛" onClick={() => eggs.open('partner')}><Sparkles size={15}/></button>
          <button type="button" className="egg-ornament egg-star" aria-label="작은 별" onClick={() => eggs.hidden('star')}>✧</button>
          <button type="button" className="egg-ornament egg-flower" aria-label="작은 해바라기" onClick={() => eggs.hidden('flower')}><Flower2 size={17}/></button>
        </section>
        <MascotMessage cue={eggs.signal.cue} dismiss={eggs.signal.clear} />
        <AmenMascot event="welcome" token="home" silent={!!eggs.dialog || !!eggs.signal.cue} />
        <section className="home-secondary" aria-label="더 둘러보기">
          <button className="tile" onClick={() => go('help')}><span className="tile-icon mint"><CircleHelp size={22} /></span><span><strong>게임 방법</strong><small>함께 나누는 순서와 진행 안내</small></span></button>
          <button className="tile" onClick={() => go('board')}><span className="tile-icon pink"><Dices size={22} /></span><span><strong>주사위 신앙 나눔판</strong><small>전도 · 일상 삶나눔 · 신앙 나눔 · 자유질문</small></span></button>
          <button className="tile" onClick={() => go('practice')}><span className="tile-icon gold"><Gamepad2 size={22} /></span><span><strong>개인 연습 모드</strong><small>혼자서도 카드를 뽑고 묵상해요</small></span></button>
          <button className="tile" onClick={() => go('mini')}><span className="tile-icon gold"><Sparkles size={22}/></span><span><strong>미니게임</strong><small>함께할 순서를 정해요</small></span></button>
          <button className="tile" onClick={() => go('settings')}><span className="tile-icon lilac"><Settings size={22} /></span><span><strong>환경설정</strong><small>화면 테마와 소리를 조정해요</small></span></button>
        </section>
        <div className="home-quote"><BookOpen size={17} aria-hidden="true"/><strong>2027 셀 주제 말씀</strong>
          <span>“{cellVerse}”</span><cite>{cellVerseReference}</cite></div>
      </> : <>
        <button className="plain back" onClick={() => go('home')}>‹ 홈으로</button>
        {(page === 'create' || page === 'join') && <section className="panel narrow">
          <div className="tile-icon mint">{page === 'create' ? <Plus size={24} /> : <ScanLine size={24} />}</div>
          <h1>{page === 'create' ? '모임방 만들기' : '모임방 참여하기'}</h1>
          <p className="muted">{page === 'create' ? '참여 코드를 만들어 지체들을 초대해요.' : '진행자에게 받은 코드와 닉네임을 입력해요.'}</p>
          <form onSubmit={enter} className="form">
            {page === 'create' ? <label>모임 이름<input required maxLength={20} value={roomName} onChange={e => setRoomName(e.target.value)} placeholder="청년 신앙 나눔" /></label> :
              <label>참여 코드<input required autoCapitalize="characters" autoComplete="off" maxLength={6} value={formCode} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="6자리 참여 코드" /></label>}
            <label>닉네임<input required autoComplete="nickname" maxLength={20} value={nickname} onChange={e => setNickname(e.target.value)} placeholder="함께 부를 이름" /></label>
            <RoomAppearance character={character} photo={photo} onPhoto={setPhoto} onPhotoBusy={setPhotoBusy} background={background} onCharacter={setCharacter}
              onBackground={setBackgroundColor} disabled={busy}/>
            {(!configured || error) && <p className="notice" role="status">{error || '실시간 모임을 열려면 배포 환경에 Firebase를 연결해 주세요. 개인 연습은 바로 이용할 수 있어요.'}</p>}
            <button className="primary" disabled={busy || photoBusy || !configured}>{busy ? '연결 중…' : page === 'create' ? '모임방 만들기' : '입장하기'}</button>
          </form>
        </section>}
        {page === 'help' && <section className="panel narrow"><h1>게임 방법</h1><ol className="steps">
          <li><strong>모임에 들어가요</strong><p>진행자가 공유한 QR 또는 6자리 코드를 사용하고, 닉네임을 정한 뒤 준비 완료를 눌러요.</p></li>
          <li><strong>두 주사위를 굴려요</strong><p>자유 참여 모드에서는 누구나 굴릴 수 있어요. 같은 칸과 질문이 모두의 화면에 나타나고, 질문에 따라 한두 분만 더 초대해요.</p></li>
          <li><strong>편한 만큼 나눠요</strong><p>같은 자리에서 목소리로 나눠요. 답변이 부담스러우면 질문 건너뛰기로 다음 카드로 넘어갈 수 있어요.</p></li>
          <li><strong>함께 들어요</strong><p>공감과 축복을 반응으로 전하고, 이야기를 보태고 싶다면 ‘함께 나눌래요’를 눌러요.</p></li>
        </ol></section>}
        {page === 'board' && <HomeSharingBoard />}
        {page === 'practice' && <section><div className="section-head"><div><h1>개인 연습 모드</h1><p className="muted">카드 한 장을 골라 나의 이야기를 떠올려 보세요.</p></div>
          <label className="inline-label">난이도<select value={level} onChange={e => setLevel(e.target.value as typeof level)}><option value="all">모든 난이도</option>{Object.entries(levels).map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></label></div>
          {practice && <QuestionCard key={practice.id} question={practice} />}
          <Cards onCard={draw} available={card => defaults.some(q => q.card === card && !q.special && (level === 'all' || q.level === level) && !seen.includes(q.id))} />
          {!!seen.length && <button className="secondary spaced" onClick={() => { setSeen([]); setPractice(undefined) }}>연습 질문 초기화</button>}</section>}
        {page === 'mini' && <HomeMini />}
        {page === 'settings' && <section className="panel narrow"><h1>환경설정</h1>
          <label className="toggle-line"><span>캐릭터 랜덤 등장 표시</span><input type="checkbox" checked={showAmen} onChange={e => { setShowAmen(e.target.checked); setAmenEnabled(e.target.checked) }} /></label>
          <label className="toggle-line"><span>다크 모드</span><input type="checkbox" checked={dark} onChange={e => setDark(e.target.checked)} /></label>
          <label className="toggle-line"><span>카드 선택 효과음</span><input type="checkbox" checked={!!audio.effects} onChange={e => audioChange('effects', e.target.checked)} /></label>
          <label className="toggle-line"><span>배경음</span><input type="checkbox" checked={!!audio.music} onChange={e => audioChange('music', e.target.checked)} /></label>
          <p className="muted">배경음 설정은 브라우저를 다시 열면 비활성화돼요.</p>
        </section>}
      </>}
    </main>
    <footer className="shell footer" onClick={event => { if (home && event.target instanceof Element && !event.target.closest('button')) eggs.ambient('footer') }}>
      {home ? <button type="button" className="egg-footer-name" onClick={() => eggs.open('letter')}>FAITH TOGETHER 2027</button> : <span>FAITH TOGETHER</span>}
      {home && <MustardSeed complete={() => eggs.open('mustard')} />}
      <span>{home ? <button className="egg-text" onClick={() => eggs.hidden('year')}>2027</button> : '2027'} 전도폭발 청년 공동체</span>
    </footer>
    {home && <HomeEggDialog egg={eggs.dialog} close={eggs.close} />}
  </>
}

function HomeMini() { return <MiniPlayground now={useClock()} /> }
