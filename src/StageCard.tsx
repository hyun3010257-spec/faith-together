import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Shuffle, Square, Volume2, X } from 'lucide-react'
import { CharacterArt, characters } from './Characters'
import { StageDancer } from './StageDancer'
import { barDuration, performanceBars, playStageMusic } from './stage-audio'
import { drawPerformance, performances, stageActs, type Performance } from './stage-music'
import { soundContext } from './ui'

export function StageCard({ performance, change, close, autoClose = false }: {
  performance: Performance; change: (next: Performance) => void; close: () => void; autoClose?: boolean
}) {
  const { act, song } = performance
  const [bar, setBar] = useState(0)
  const [countdown, setCountdown] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [audioNote, setAudioNote] = useState('')
  const timers = useRef<number[]>([])
  const music = useRef<() => void>(undefined)
  const voiced = useRef(false)
  const closeRef = useRef(close)
  closeRef.current = close
  const barMs = barDuration(performance.bpm) * 1000
  const rapping = act === 'yechan' && bar < 4
  const displayingLyrics = rapping ? song.rap : song.chorus

  function clearPlayback() {
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = []
    music.current?.()
    music.current = undefined
    if (voiced.current) window.speechSynthesis?.cancel()
    voiced.current = false
  }

  useEffect(() => {
    if (act === 'yechan') window.speechSynthesis?.getVoices()
    return clearPlayback
  }, [])

  useEffect(() => {
    if (!autoClose || playing) return
    const timer = window.setTimeout(() => closeRef.current(), 20000)
    return () => window.clearTimeout(timer)
  }, [autoClose, playing])

  function stop() {
    clearPlayback()
    setPlaying(false)
    setCountdown(0)
  }

  function play() {
    clearPlayback()
    const context = soundContext()
    if (!context) {
      setAudioNote('이 브라우저에서는 무대 소리를 재생할 수 없어요.')
      return
    }
    setAudioNote('')
    setPlaying(true)
    setBar(0)
    setCountdown(3)
    music.current = playStageMusic(context, performance)
    for (let second = 1; second <= 3; second++) {
      timers.current.push(window.setTimeout(() => setCountdown(3 - second), second * 1000))
    }
    for (let i = 1; i < performanceBars; i++) {
      timers.current.push(window.setTimeout(() => setBar(i), 3000 + i * barMs))
    }
    timers.current.push(window.setTimeout(stop, 3000 + performanceBars * barMs + 150))
    if (act !== 'yechan') return
    const speech = window.speechSynthesis
    const voice = speech?.getVoices().find(candidate => candidate.lang.toLowerCase().startsWith('ko'))
    if (!voice) {
      setAudioNote('한국어 음성은 기기에 따라 달라요. 반주와 합성 보컬 후렴이 재생돼요.')
      return
    }
    // Start in the click handler so browsers that require a user gesture can speak.
    const lyrics = new SpeechSynthesisUtterance(`셋. 둘. 하나. ${song.rap.join('. ')}`)
    lyrics.voice = voice
    lyrics.lang = voice.lang
    lyrics.rate = 1.27
    voiced.current = true
    speech.speak(lyrics)
    timers.current.push(window.setTimeout(() => {
      speech.cancel()
      voiced.current = false
    }, 3000 + 4 * barMs))
  }

  const name = characters[act][0]
  const { title, button } = stageActs[act]
  const lights = ['#f08ac4', '#79e7ce', '#f4bc7c', '#8eafff', '#e3a2ff', '#77e5ad', '#ea8982', '#e9db86']
  return <aside className={`amen-panel rap-card stage-${act}`} aria-label={`${name} ${title}`} data-playing={playing && !countdown}
    style={{ '--stage-accent': lights[performance.palette], '--stage-beat': `${60 / performance.bpm}s` } as CSSProperties}>
    <div className="stage-visual">
      <div className="stage-light" aria-hidden="true"/>
      {act === 'dancer' ? <StageDancer/> : <CharacterArt character={act} mood="smile" className="rap-performer"/>}
      {countdown > 0 && <span className="stage-count" role="status">
        {act !== 'dj' && <CharacterArt character="dj" mood="smile"/>} DJ 온비트 · {countdown}
      </span>}
      {act === 'dj' && <div className="stage-meter" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${i * -.08}s` }}/>)}</div>}
    </div>
    <div className="stage-info">
      <div className="stage-byline">{name} · {title} <span>{performance.bpm} BPM</span></div>
      <h3>{performance.title}</h3>
      <label className="stage-track">곡 선택
        <select value={performance.id} onChange={event => {
          const next = performances.find(item => item.id === event.target.value)
          if (next) change(next)
        }}>{performances.filter(item => item.act === act).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select>
      </label>
      <ol className="rap-lyrics">{displayingLyrics.map((line, i) =>
        <li key={line} data-current={playing && !countdown && bar % 4 === i ? 'true' : undefined}>{line}</li>)}</ol>
      <div className="button-row stage-controls">
        {playing ? <button type="button" className="secondary" onClick={stop}><Square size={16}/> 공연 멈추기</button> :
          <button type="button" className="secondary" onClick={play}><Volume2 size={17}/> {button}</button>}
        <button type="button" className="secondary" onClick={() => change(drawPerformance(act, performance))}><Shuffle size={16}/> 다른 버전</button>
      </div>
      {audioNote && <small role="status">{audioNote}</small>}
    </div>
    <button type="button" className="icon-button stage-close" aria-label="공연 닫기" onClick={close}><X size={17}/></button>
  </aside>
}
