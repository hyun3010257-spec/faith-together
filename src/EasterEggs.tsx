import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bean, Fish, Sprout, X } from 'lucide-react'
import { useMascotCue, type Cue } from './Amen'
import { CharacterArt } from './Characters'
import { partnerQuestions } from './game'
import './easter-eggs.css'

type Egg = 'partner' | 'fish' | 'prayer' | 'letter' | 'mustard'


export function useHomeEggs(home: boolean) {
  const [dialog, setDialog] = useState<Egg | null>(null)
  const signal = useMascotCue()
  const shown = useRef(new Set<number>())
  useEffect(() => {
    if (!home) { shown.current.clear(); setDialog(null); signal.clear(); return }
    if (dialog) return
    let timeout: number | undefined
    let elapsed = 0
    let visibleSince = document.hidden ? 0 : Date.now()
    let lastPointer: [number, number] | undefined
    const stops = [
      [30000, { cast: ['amen'], line: '모예?', pose: 'tilt', place: 'edge', durationMs: 3000 }],
      [90000, { cast: ['shalom'], line: '혹시 주무세요...?', pose: 'hide', mood: 'sleepy', place: 'footer' }],
      [180000, { cast: ['word'], line: '기다리는 동안 말씀 한 구절 어때요?', pose: 'read', place: 'footer',
        citation: '“항상 기뻐하라” · 데살로니가전서 5장 16절 (개역한글)' }],
    ] as const
    function schedule() {
      window.clearTimeout(timeout)
      if (!visibleSince) return
      const next = stops.find(([at]) => !shown.current.has(at))
      if (!next) return
      const [at, cue] = next
      timeout = window.setTimeout(() => {
        shown.current.add(at)
        signal.send({ ...cue, cast: [...cue.cast] })
        schedule()
      }, Math.max(0, at - elapsed - (Date.now() - visibleSince)))
    }
    function activity() { elapsed = 0; visibleSince = document.hidden ? 0 : Date.now(); schedule() }
    function pointer(event: PointerEvent) {
      const next: [number, number] = [event.clientX, event.clientY]
      if (lastPointer && Math.hypot(next[0] - lastPointer[0], next[1] - lastPointer[1]) < 12) return
      lastPointer = next
      activity()
    }
    function visibility() {
      if (document.hidden) { if (visibleSince) elapsed += Date.now() - visibleSince; visibleSince = 0 }
      else visibleSince = Date.now()
      schedule()
    }
    const events = ['pointerdown', 'click', 'scroll', 'keydown']
    events.forEach(name => document.addEventListener(name, activity, { capture: true, passive: true }))
    document.addEventListener('pointermove', pointer, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    schedule()
    return () => {
      window.clearTimeout(timeout)
      events.forEach(name => document.removeEventListener(name, activity, { capture: true }))
      document.removeEventListener('pointermove', pointer)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [home, !!dialog])

  function word(term: 'we' | 'faith' | 'join') {
    if (term === 'we') signal.send({ cast: ['amen', 'thanks'], line: '혼자가 아니라 우리!', pose: 'jump', place: 'near-title',
      citation: '우리는 그리스도 안에서 한 몸입니다. · 로마서 12:5' })
    if (term === 'faith') signal.send({ cast: ['grow'], line: '예수님을 믿으면 구원을 받습니다!', pose: 'jump', place: 'near-title',
      citation: '“주 예수를 믿으라 그리하면 너와 네 집이 구원을 받으리라” · 사도행전 16:31 (개역개정 발췌)' })
    if (term === 'join') signal.send({ cast: ['gospel'], line: '우리를 하나로 잇는 분은 예수 그리스도!', pose: 'wave', place: 'near-title',
      citation: '에베소서 2:14' })
  }
  const discoveries: Record<string, Cue> = {
    verse: { cast: ['word'], line: '서로를 돌아보는 시간이 되기를.', pose: 'read', place: 'near-title', citation: '“서로 돌아보아 사랑과 선행을 격려하며” · 히브리서 10장 24절 (개역개정 발췌)' },
    peek: { cast: ['amen'], line: '나 불렀양?', pose: 'peek', place: 'edge' },
    empty: { cast: ['amen'], line: '나 불렀양?', pose: 'peek', place: 'edge' },
    logo: { cast: ['word'], line: '말씀 한 구절 보고 가실게요~', pose: 'read', place: 'upper-start',
      citation: '“너희 모든 일을 사랑으로 행하라” · 고린도전서 16장 14절 (개역한글)' },
    footer: { cast: ['gospel'], line: '여기까지 오셨다구요?', pose: 'peek', place: 'footer' },
    star: { cast: ['word'], line: '예수님은 세상의 빛!', pose: 'speech', place: 'upper-end' },
    flower: { cast: ['thanks'], line: '감사는 무료입니다!', pose: 'jump', place: 'upper-end' },
    year: { cast: ['amen'], line: '올해도 함께 가보자양!', pose: 'wave', place: 'footer' },
    faith: { cast: ['grow'], line: '우리의 믿음의 시작과 끝은 예수님!', pose: 'jump', place: 'near-title' },
    together: { cast: ['gospel'], line: '함께 복음을 전해요!', pose: 'wave', place: 'near-title' },
    subtitle: { cast: ['thanks'], line: '함께해서 감사해요!', pose: 'jump', place: 'near-title' },
    sprout: { cast: ['grow'], line: '믿음도 자라고 있어요!', pose: 'jump', place: 'footer' },
    fish: { cast: ['gospel'], line: '사람을 낚는 어부!', pose: 'run', place: 'edge' },
    cloud: { cast: ['shalom'], line: '걱정 대신 기도해요.', pose: 'peek', place: 'upper-end' },
  }
  function hidden(spot: keyof typeof discoveries) { if (!dialog) signal.send(discoveries[spot]) }
  function ambient(spot: 'empty' | 'logo' | 'footer') {
    if ((spot === 'logo' || Math.random() < .1) && !signal.cue) hidden(spot)
  }
  return { word, ambient, hidden, dialog, signal, open: (egg: Egg) => { signal.clear(); setDialog(egg) }, close: () => setDialog(null) }
}
export function MustardSeed({ complete }: { complete: () => void }) {
  return <button type="button" className="egg-seed egg-seed-0" aria-label="겨자씨" onClick={complete}>
    <Bean size={16} aria-hidden="true" />
  </button>
}
export function HiddenFish({ onDiscover }: { onDiscover: () => void }) {
  return <button type="button" className="egg-fish" aria-label="물고기" onClick={onDiscover}><Fish size={19} aria-hidden="true" /></button>
}

function EggDialog({ label, variant, children, close }: { label: string; variant: Egg; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const current = dialog.current
    current?.showModal()
    return () => current?.close()
  }, [])
  return <dialog ref={dialog} aria-label={label} className={`egg-dialog egg-dialog-${variant}`} onCancel={e => { e.preventDefault(); close() }}>
    <button type="button" className="icon-button egg-close" aria-label="닫기" onClick={close}><X size={18} /></button>
    {children}
  </dialog>
}

function Prayer({ close }: { close: () => void }) {
  const [seconds, setSeconds] = useState(10)
  useEffect(() => {
    const end = Date.now() + 10000
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setSeconds(left)
      if (!left) window.clearInterval(timer)
    }, 150)
    return () => window.clearInterval(timer)
  }, [])
  return <EggDialog label="잠깐! 기도했나요?" variant="prayer" close={close}>
    <CharacterArt character="shalom" pose="peek" />
    <div className="kicker">WAIT! DID YOU PRAY?</div><p>걱정 대신 기도해요.</p><h2>잠깐! 기도했나요?</h2>
    {seconds > 0 ? <p className="egg-countdown" role="timer">{seconds}</p> :
      <p role="status">“무엇을 하든 먼저 하나님께 기도하는 우리가 되기를.”</p>}
  </EggDialog>
}

function PartnerPreview({ close }: { close: () => void }) {
  const [question, setQuestion] = useState(() => Math.floor(Math.random() * partnerQuestions.length))
  return <EggDialog label="동역 카드" variant="partner" close={close}>
    <div className="egg-gold-particles" aria-hidden="true">✦ ✧ ✦</div>
    <div className="kicker">SECRET CARD 07</div><h2>동역 카드</h2>
    <blockquote>“우리는 하나님의 동역자들이요”<cite>고린도전서 3장 9절</cite></blockquote>
    <p aria-live="polite">{partnerQuestions[question].text}</p>
    <button className="secondary spaced" onClick={() => setQuestion((question + 1) % partnerQuestions.length)}>다른 질문 보기</button>
    <p className="egg-preview-note">모임방 제목 옆에 숨은 반짝임을 한 번 누르면 함께 사용할 수 있어요.</p>
  </EggDialog>
}

export function HomeEggDialog({ egg, close }: { egg: Egg | null; close: () => void }) {
  if (!egg) return null
  if (egg === 'prayer') return <Prayer close={close} />
  if (egg === 'partner') return <PartnerPreview close={close} />
  if (egg === 'fish') return <EggDialog label="숨겨진 물고기" variant="fish" close={close}>
    <div className="egg-swim" aria-hidden="true"><CharacterArt character="gospel" pose="run" /></div>
    <h2>사람을 낚는 어부!</h2><blockquote>“나를 따라오라 내가 너희를 사람을 낚는 어부가 되게 하리라”<cite>마태복음 4장 19절</cite></blockquote>
    <p>“우리 함께 복음을 전하는 사람으로 살아가요!”</p>
  </EggDialog>
  if (egg === 'mustard') return <EggDialog label="겨자씨의 기적" variant="mustard" close={close}>
    <div className="egg-growth" aria-hidden="true"><Bean/><Sprout/><CharacterArt character="grow" pose="jump"/></div><h2>겨자씨의 기적</h2><p>믿음도 자라고 있어요!</p>
    <blockquote>“천국은 마치 사람이 자기 밭에 갖다 심은 겨자씨 한 알 같으니 이는 모든 씨보다 작은 것이로되 자란 후에는 풀보다 커서 나무가 되매 공중의 새들이 와서 그 가지에 깃들이느니라”<cite>마태복음 13장 31~32절</cite></blockquote>
    <p>“작은 믿음의 시작이 하나님 나라의 아름다운 열매로 이어지기를.”</p>
  </EggDialog>
  return <EggDialog label="숨겨진 편지" variant="letter" close={close}>
    <h2>숨겨진 편지</h2>
    <p>이 프로그램을 만든 이유는 단순히 재미있는 시간을 보내기 위해서만은 아닙니다.</p>
    <p>서로의 신앙을 조금 더 알아가고, 서로를 위해 기도하며, 함께 복음을 전하는 동역자가 되었으면 좋겠습니다.</p>
    <p>우리가 함께하는 모든 순간이 하나님 안에서 의미 있는 시간이 되기를 소망합니다.</p>
    <p>우리, 믿음으로 잇다.</p><p className="egg-signature">FAITH TOGETHER 2027</p>
  </EggDialog>
}
