import { BookOpen, Footprints, Flower2, Hand, MessageCircle, Sparkles } from 'lucide-react'
import { cardIds, cards, levels, type Card, type Question } from './game'
import { useEffect, useState } from 'react'

const icons = { grateful: Flower2, word: BookOpen, blessing: Hand, open: MessageCircle, practice: Footprints, partner: Sparkles }
export function CardIcon({ card, size = 24 }: { card: Card; size?: number }) {
  if (card === 'prayer') return <span className="prayer-icon" style={{ fontSize: size * .84 }} aria-hidden="true">🙏</span>
  const Icon = icons[card]
  return <Icon size={size} strokeWidth={1.65} aria-hidden="true" />
}
export function Cards({ onCard, available, disabled = false, deck = cardIds }: { onCard: (card: Card) => void; available?: (card: Card) => boolean; disabled?: boolean; deck?: readonly Card[] }) {
  return <div className="cards">{deck.map(card => {
    const enabled = !available || available(card)
    return <button type="button" className={`card card-${card}`} key={card} onClick={() => onCard(card)} disabled={!enabled || disabled}>
      <span className="card-icon"><CardIcon card={card} /></span>
      <strong>{cards[card][0]}</strong><span>{enabled ? cards[card][1] : '남은 질문 없음'}</span>
    </button>
  })}</div>
}
export function QuestionCard({ question }: { question: Question }) {
  return <article className={`question card-${question.card}`} key={question.id} aria-live="polite">
    <span className="card-icon">{question.special ? <Sparkles size={24} /> : <CardIcon card={question.card} />}</span>
    <div className="kicker">{question.special ? '모두의 질문' : `${cards[question.card][0]} · ${levels[question.level]}`}</div>
    <h2>{question.text}</h2>
    {question.special && <p>이야기하고 싶은 분부터 자유롭게 나눠요.</p>}
  </article>
}
export const cellVerse = '너희가 첫날부터 이제까지 복음을 위한 일에 참여하고 있기 때문이라'
export const cellVerseReference = '빌립보서 1장 5절 · 개역개정'
export function Opening() {
  return <blockquote className="verse"><BookOpen size={19} aria-hidden="true" /><div>
    <strong>2027 셀 주제 말씀</strong><p>“{cellVerse}”</p><cite>{cellVerseReference}</cite>
  </div></blockquote>
}
type AudioPreferences = { effects: boolean; music: boolean }
let audio: AudioContext | undefined
let background: { tones: OscillatorNode[]; gain: GainNode } | undefined
export function audioPreferences(): AudioPreferences {
  try { return JSON.parse(localStorage.getItem('faith.audio') || '{}') } catch { return { effects: false, music: false } }
}
export function soundContext() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  void audio.resume().catch(() => undefined)
  return audio
}
export function playChime() {
  if (!audioPreferences().effects) return
  const context = soundContext()
  if (!context) return
  const note = context.createOscillator()
  const volume = context.createGain()
  const start = context.currentTime
  note.type = 'sine'
  note.frequency.setValueAtTime(440, start)
  note.frequency.setValueAtTime(660, start + .12)
  volume.gain.setValueAtTime(.075, start)
  volume.gain.exponentialRampToValueAtTime(.001, start + .42)
  note.connect(volume).connect(context.destination)
  note.start(start)
  note.stop(start + .43)
}
export function setBackground(on: boolean) {
  if (!on) {
    background?.tones.forEach(tone => tone.stop())
    background?.gain.disconnect()
    background = undefined
    return
  }
  if (background) return
  const context = soundContext()
  if (!context) return
  const gain = context.createGain()
  gain.gain.value = .012
  gain.connect(context.destination)
  const tones = [130.81, 196, 261.63, .23].map((pitch, i) => {
    const tone = context.createOscillator()
    tone.frequency.value = pitch
    if (i === 3) {
      const mod = context.createGain()
      mod.gain.value = .006
      tone.connect(mod).connect(gain.gain)
    } else tone.connect(gain)
    tone.start()
    return tone
  })
  background = { tones, gain }
}
export function useClock() {
  const [time, setTime] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setTime(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])
  return time
}
