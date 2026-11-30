import { useEffect, useRef, useState } from 'react'
import { Volume2, X } from 'lucide-react'
import { CharacterArt, characters } from './Characters'
import { playRapBeat } from './ui'

const verses = [
  ['모예? 내 이름은 예찬, 마이크 체크!', '각자 다른 하루가 여기서 만났네.', '한 사람의 이야기에 다 같이 귀를 열어,', '고마운 마음 하나 챙겨서 집에 가요!'],
  ['주사위 데굴데굴, 질문 하나 착!', '처음엔 어색해도 한마디씩 탁.', '말하고 싶을 때만 내 이야기를 꺼내,', '가만히 들어 주는 것도 나눔의 박자!'],
  ['햇살이 옆에 앉아, 예찬이는 박자!', '작은 친절 하나가 하루를 환하게.', '안부 한 줄, 이름 한 번, 따뜻한 인사,', '이번 주엔 내가 먼저 건네 볼까?'],
] as const
export type RapVerse = typeof verses[number]

export function drawRap(except?: RapVerse) {
  const choices = verses.filter(verse => verse !== except)
  return choices[Math.floor(Math.random() * choices.length)]
}

export function RapCard({ verse, close, autoClose = false }: { verse: RapVerse; close: () => void; autoClose?: boolean }) {
  const [bar, setBar] = useState(0)
  const [played, setPlayed] = useState(false)
  const [beatOnly, setBeatOnly] = useState(false)
  const stop = useRef<() => void>(undefined)
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    if (!autoClose) return
    const timer = window.setTimeout(() => closeRef.current(), played ? 15000 : 20000)
    return () => window.clearTimeout(timer)
  }, [autoClose, played])
  useEffect(() => {
    window.speechSynthesis?.getVoices()
    const timers = verse.slice(1).map((_, i) => window.setTimeout(() => setBar(i + 1), (i + 1) * 2150))
    return () => {
      timers.forEach(timer => window.clearTimeout(timer))
      stop.current?.()
    }
  }, [verse])
  function listen() {
    const stopBeat = playRapBeat()
    const speech = window.speechSynthesis
    const voice = speech?.getVoices().find(candidate => candidate.lang.toLowerCase().startsWith('ko'))
    if (voice) {
      const lyrics = new SpeechSynthesisUtterance(verse.join(' '))
      lyrics.voice = voice
      lyrics.lang = voice.lang
      lyrics.rate = 1.1
      speech.speak(lyrics)
    }
    setBeatOnly(!voice)
    setPlayed(true)
    stop.current = () => { stopBeat?.(); if (voice) speech.cancel() }
  }
  return <aside className="amen-panel rap-card" aria-label="예찬이 랩">
    <CharacterArt character="yechan" mood="smile" className="rap-performer"/>
    <div className="amen-speech">
      <strong>{characters.yechan[0]} · 랩 타임</strong>
      <ol className="rap-lyrics">{verse.map((line, i) => <li key={line} data-current={bar === i ? 'true' : undefined}>{line}</li>)}</ol>
      <button type="button" className="secondary" disabled={played} onClick={listen}><Volume2 size={17}/> 랩 듣기</button>
      {beatOnly && <small role="status">한국어 음성이 제공되지 않아 비트와 가사를 재생해요.</small>}
    </div>
    <button type="button" className="icon-button" aria-label="랩 닫기" onClick={close}><X size={17}/></button>
  </aside>
}
