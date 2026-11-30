import { useEffect, useRef, useState } from 'react'
import { Volume2, X } from 'lucide-react'
import { CharacterArt, characters } from './Characters'
import { playRapBeat } from './ui'

export const stageActs = {
  yechan: { title: '랩', button: '랩 듣기' },
  dancer: { title: '댄스', button: '비트에 맞춰 춤추기' },
  dj: { title: '무대', button: '비트 틀기' },
} as const
export type StageAct = keyof typeof stageActs

export type Performance = { id: string; act: StageAct; lines: readonly string[] }

const performances: Performance[] = [
  { id: 'mic', act: 'yechan', lines: ['모예? MC 찬빛, 마이크 체크!', '각자 다른 하루가 여기서 만났네.', '한 사람의 이야기에 다 같이 귀를 열어,', '고마운 마음 하나 챙겨서 집에 가요!'] },
  { id: 'dice', act: 'yechan', lines: ['주사위 데굴데굴, 질문 하나 착!', '처음엔 어색해도 한마디씩 탁.', '말하고 싶을 때 내 이야기를 꺼내,', '가만히 들어 주는 것도 나눔의 박자!'] },
  { id: 'steps', act: 'dancer', lines: ['왼쪽으로 한 발!', '오른쪽으로 한 발!', '손뼉 짝짝!', '마지막엔 한 번 더!'] },
  { id: 'shoulders', act: 'dancer', lines: ['왼쪽 어깨 톡!', '오른쪽 어깨 톡!', '두 손을 위로!', '박자에 맞춰 손뼉!'] },
  { id: 'mix', act: 'dj', lines: ['셋, 둘, 하나!', '첫 박자, 쿵!', '손뼉으로 박자를 받아요.', '이 비트를 다음 무대로!'] },
]

export function drawPerformance(act?: StageAct, except?: Performance) {
  const available = performances.filter(performance => !act || performance.act === act)
  const choices = available.length > 1 ? available.filter(performance => performance !== except) : available
  return choices[Math.floor(Math.random() * choices.length)]
}

export function StageCard({ performance, close, autoClose = false }: { performance: Performance; close: () => void; autoClose?: boolean }) {
  const { act, lines } = performance
  const [bar, setBar] = useState(0)
  const [countdown, setCountdown] = useState(0)
  const [played, setPlayed] = useState(false)
  const [beatOnly, setBeatOnly] = useState(false)
  const timers = useRef<number[]>([])
  const stopBeat = useRef<() => void>(undefined)
  const voiced = useRef(false)
  const closeRef = useRef(close)
  closeRef.current = close

  function stepThrough(delay: number) {
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = lines.map((_, i) => window.setTimeout(() => setBar(i), delay + i * 2150))
  }

  useEffect(() => {
    if (!autoClose) return
    const timer = window.setTimeout(() => closeRef.current(), played ? 16000 : 20000)
    return () => window.clearTimeout(timer)
  }, [autoClose, played])

  useEffect(() => {
    if (act === 'yechan') window.speechSynthesis?.getVoices()
    stepThrough(0)
    return () => {
      timers.current.forEach(id => window.clearTimeout(id))
      stopBeat.current?.()
      if (voiced.current) window.speechSynthesis?.cancel()
    }
  }, [performance.id])

  function play() {
    setPlayed(true)
    setBar(0)
    setCountdown(3)
    stopBeat.current = playRapBeat(3)
    stepThrough(3000)
    for (let second = 1; second <= 3; second++) {
      timers.current.push(window.setTimeout(() => setCountdown(3 - second), second * 1000))
    }
    if (act !== 'yechan') return
    const speech = window.speechSynthesis
    const voice = speech?.getVoices().find(candidate => candidate.lang.toLowerCase().startsWith('ko'))
    setBeatOnly(!voice)
    if (!voice) return
    const lyrics = new SpeechSynthesisUtterance(`셋. 둘. 하나. ${lines.join(' ')}`)
    lyrics.voice = voice
    lyrics.lang = voice.lang
    lyrics.rate = 1.1
    voiced.current = true
    speech.speak(lyrics)
  }

  const name = characters[act][0]
  const { title, button } = stageActs[act]
  return <aside className={`amen-panel rap-card stage-${act}`} aria-label={`${name} ${title}`}>
    <div className="stage-visual">
      <CharacterArt key={played && !countdown ? 'playing' : 'preview'} character={act} mood="smile" className="rap-performer"/>
      {countdown > 0 && <span className="stage-count" role="status">
        {act !== 'dj' && <CharacterArt character="dj" mood="smile"/>} DJ 온비트 · {countdown}
      </span>}
    </div>
    <div className="amen-speech">
      <strong>{name} · {title}</strong>
      <ol className="rap-lyrics">{lines.map((line, i) => <li key={line} data-current={!countdown && bar === i ? 'true' : undefined}>{line}</li>)}</ol>
      <button type="button" className="secondary" disabled={played} onClick={play}><Volume2 size={17}/> {button}</button>
      {beatOnly && <small role="status">한국어 음성이 제공되지 않아 비트와 가사가 나와요.</small>}
    </div>
    <button type="button" className="icon-button" aria-label="공연 닫기" onClick={close}><X size={17}/></button>
  </aside>
}
