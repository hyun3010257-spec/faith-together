import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Bean, Fish, Flower2, Heart, Sparkles, Sprout, TreeDeciduous, X } from 'lucide-react'
import { partnerQuestions } from './game'
import './easter-eggs.css'

const TAP_WINDOW = 1500
const HOLD_TIME = 3000
type Egg = 'partner' | 'fish' | 'prayer' | 'letter' | 'mustard'

export function useHiddenPress(tap?: (count: number) => boolean | void, hold?: () => void) {
  const count = useRef(0)
  const last = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const consumed = useRef(false)
  const startPoint = useRef<{ x: number; y: number } | null>(null)
  const handlers = useRef({ tap, hold })
  handlers.current = { tap, hold }
  const stop = () => window.clearTimeout(timer.current)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  function begin() {
    stop()
    consumed.current = false
    if (handlers.current.hold) timer.current = window.setTimeout(() => {
      consumed.current = true
      count.current = 0
      handlers.current.hold?.()
    }, HOLD_TIME)
  }
  return {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0 || !event.isPrimary) return
      startPoint.current = { x: event.clientX, y: event.clientY }
      begin()
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      const start = startPoint.current
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) stop()
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    onBlur: stop,
    onContextMenu(event: React.MouseEvent<HTMLButtonElement>) {
      if (handlers.current.hold) event.preventDefault()
    },
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (handlers.current.hold && (event.key === ' ' || event.key === 'Enter')) {
        if (event.key === 'Enter') event.preventDefault()
        if (!event.repeat) begin()
      }
    },
    onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
      if (event.key !== ' ' && event.key !== 'Enter') return
      stop()
      if (handlers.current.hold && event.key === 'Enter') event.currentTarget.click()
    },
    onClick() {
      if (consumed.current) {
        consumed.current = false
        return
      }
      const now = Date.now()
      count.current = now - last.current <= TAP_WINDOW ? count.current + 1 : 1
      last.current = now
      if (handlers.current.tap?.(count.current)) count.current = 0
    },
  }
}

export function useHomeEggs() {
  const [dialog, setDialog] = useState<Egg | null>(null)
  const [effect, setEffect] = useState<{ kind: 'verse' | 'burst' } | null>(null)
  useEffect(() => {
    if (!effect) return
    const timeout = window.setTimeout(() => setEffect(null), effect.kind === 'burst' ? 3000 : 4400)
    return () => window.clearTimeout(timeout)
  }, [effect])
  const title = useHiddenPress(count => {
    if (count === 7) setEffect(previous => previous?.kind === 'burst' ? previous : { kind: 'verse' })
    if (count === 15) { setEffect({ kind: 'burst' }); return true }
  }, () => { setEffect(null); setDialog('partner') })
  const logo = useHiddenPress(count => {
    if (count === 5) { setDialog('prayer'); return true }
  })
  const footer = useHiddenPress(count => {
    if (count === 5) { setDialog('letter'); return true }
  })
  return { title, logo, footer, dialog, effect, open: setDialog, close: () => setDialog(null) }
}

const treeStages = [Bean, Bean, Sprout, Flower2, TreeDeciduous, TreeDeciduous]
const treeLabels = ['겨자씨', '씨앗', '새싹', '작은 식물', '작은 나무', '커다란 나무']
export function MustardSeed({ complete }: { complete: () => void }) {
  const [stage, setStage] = useState(0)
  const Plant = treeStages[stage]
  return <button type="button" className={`egg-seed egg-seed-${stage}`} aria-label={treeLabels[stage]} onClick={() => {
    if (stage === 5) { setStage(0); return }
    setStage(stage + 1)
    if (stage === 4) complete()
  }}><Plant key={stage} size={[15, 17, 20, 25, 32, 40][stage]} aria-hidden="true" /></button>
}

export function HiddenFish({ onDiscover }: { onDiscover: () => void }) {
  return <button type="button" className="egg-fish" aria-label="물고기" onClick={onDiscover}><Fish size={19} aria-hidden="true" /></button>
}

export function EggEffect({ effect }: { effect: 'verse' | 'burst' | null }) {
  if (!effect) return null
  if (effect === 'verse') return <aside className="egg-verse-pop" role="status">
    <Sparkles size={18} aria-hidden="true" /><p>“서로 돌아보아 사랑과 선행을 격려하며”</p><cite>히브리서 10장 24절</cite>
  </aside>
  return <div className="egg-burst" role="status">
    <strong>{Array.from('모예? 감사린').map((letter, i) => <span aria-hidden="true" key={i} style={{ animationDelay: `${i * 55}ms` }}>{letter}</span>)}</strong>
    <span className="egg-screen-reader">모예? 감사린</span>
    {[0, 1, 2, 3, 4, 5].map(i => <i key={i} className={`egg-burst-particle egg-burst-${i}`} aria-hidden="true">
      {i % 2 ? <Heart size={28} /> : <Sparkles size={33} />}
    </i>)}
  </div>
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
    <div className="kicker">WAIT! DID YOU PRAY?</div><h2>잠깐! 기도했나요?</h2>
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
    <p className="egg-preview-note">모임방 제목을 길게 누르면 함께 사용할 수 있어요.</p>
  </EggDialog>
}

export function HomeEggDialog({ egg, close }: { egg: Egg | null; close: () => void }) {
  if (!egg) return null
  if (egg === 'prayer') return <Prayer close={close} />
  if (egg === 'partner') return <PartnerPreview close={close} />
  if (egg === 'fish') return <EggDialog label="숨겨진 물고기" variant="fish" close={close}>
    <div className="egg-swim" aria-hidden="true"><Fish size={46} /></div>
    <blockquote>“나를 따라오라 내가 너희를 사람을 낚는 어부가 되게 하리라”<cite>마태복음 4장 19절</cite></blockquote>
    <p>“우리 함께 복음을 전하는 사람으로 살아가요!”</p>
  </EggDialog>
  if (egg === 'mustard') return <EggDialog label="겨자씨의 기적" variant="mustard" close={close}>
    <TreeDeciduous className="egg-tree" size={60} aria-hidden="true" /><h2>겨자씨의 기적</h2>
    <blockquote>“천국은 마치 사람이 자기 밭에 갖다 심은 겨자씨 한 알 같으니 이는 모든 씨보다 작은 것이로되 자란 후에는 풀보다 커서 나무가 되매 공중의 새들이 와서 그 가지에 깃들이느니라”<cite>마태복음 13장 31~32절</cite></blockquote>
    <p>“작은 믿음의 시작이 하나님 나라의 아름다운 열매로 이어지기를.”</p>
  </EggDialog>
  return <EggDialog label="개발자의 숨겨진 편지" variant="letter" close={close}>
    <h2>개발자의 숨겨진 편지</h2>
    <p>이 프로그램을 만든 이유는 단순히 재미있는 시간을 보내기 위해서만은 아닙니다.</p>
    <p>서로의 신앙을 조금 더 알아가고, 서로를 위해 기도하며, 함께 복음을 전하는 동역자가 되었으면 좋겠습니다.</p>
    <p>우리가 함께하는 모든 순간이 하나님 안에서 의미 있는 시간이 되기를 소망합니다.</p>
    <p>우리, 믿음으로 잇다.</p><p className="egg-signature">FAITH TOGETHER 2027</p>
  </EggDialog>
}
