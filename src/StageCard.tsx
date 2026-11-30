import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Shuffle, Square, Volume2, X } from 'lucide-react'
import { CharacterArt, characters } from './Characters'
import { StageDancer } from './StageDancer'
import { barDuration, performanceBars, playStageMusic } from './stage-audio'
import { drawPerformance, performances, stageActs, type Performance } from './stage-music'
import { soundContext } from './ui'
import { fetchKoreanVoice, startVoice } from './korean-voice'

export function StageCard({ performance, change, close, autoClose = false }: {
  performance: Performance; change: (next: Performance) => void; close: () => void; autoClose?: boolean
}) {
  const { act, song } = performance
  const [bar, setBar] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [audioNote, setAudioNote] = useState('')
  const timers = useRef<number[]>([])
  const music = useRef<() => void>(undefined)
  const voices = useRef<AudioBufferSourceNode[]>([])
  const playback = useRef(0)
  const closeRef = useRef(close)
  closeRef.current = close
  const barMs = barDuration(performance.bpm) * 1000
  const rapping = act === 'yechan' && bar < 4
  const displayingLyrics = rapping ? song.rap : song.chorus

  function clearPlayback() {
    playback.current++
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = []
    music.current?.()
    music.current = undefined
    voices.current.forEach(source => source.stop())
    voices.current = []
  }

  useEffect(() => {
    void fetchKoreanVoice(performance.id).catch(() => undefined)
    return clearPlayback
  }, [])

  useEffect(() => {
    if (!autoClose || playing || loading) return
    const timer = window.setTimeout(() => closeRef.current(), 20000)
    return () => window.clearTimeout(timer)
  }, [autoClose, playing, loading])

  function stop() {
    clearPlayback()
    setPlaying(false)
    setLoading(false)
  }

  async function play() {
    clearPlayback()
    const context = soundContext()
    if (!context) {
      setAudioNote('이 브라우저에서는 무대 소리를 재생할 수 없어요.')
      return
    }
    setAudioNote('')
    setLoading(true)
    setBar(0)
    const ticket = playback.current
    let buffer: AudioBuffer | undefined
    try {
      buffer = await context.decodeAudioData((await fetchKoreanVoice(performance.id)).slice(0))
    } catch {
      if (ticket === playback.current) setAudioNote('한국어 음원을 불러오지 못해 반주를 재생해요.')
    }
    if (ticket !== playback.current) return
    const audioAt = context.currentTime + .035
    music.current = playStageMusic(context, performance, .035)
    if (buffer) {
      voices.current = Array.from({ length: performanceBars }, (_, i) =>
        startVoice(context, buffer, performance.id, i, audioAt + i * barMs / 1000, barMs / 1000 - .07))
    }
    setLoading(false)
    setPlaying(true)
    for (let i = 1; i < performanceBars; i++) {
      timers.current.push(window.setTimeout(() => setBar(i), 35 + i * barMs))
    }
    timers.current.push(window.setTimeout(stop, performanceBars * barMs + 150))
  }

  const name = characters[act][0]
  const { title, button } = stageActs[act]
  const lights = ['#f08ac4', '#79e7ce', '#f4bc7c', '#8eafff', '#e3a2ff', '#77e5ad', '#ea8982', '#e9db86']
  return <aside className={`amen-panel rap-card stage-${act}`} aria-label={`${name} ${title}`} data-playing={playing} data-groove={song.groove}
    style={{ '--stage-accent': lights[performance.palette], '--stage-beat': `${60 / performance.bpm}s` } as CSSProperties}>
    <div className="stage-visual">
      <div className="stage-light" aria-hidden="true"/>
      {act === 'dancer' ? <StageDancer/> : <CharacterArt character={act} mood="smile" className="rap-performer"/>}
      {act === 'yechan' && <div className="stage-duet"><StageDancer/></div>}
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
        <li key={line} data-current={playing && bar % 4 === i ? 'true' : undefined}>{line}</li>)}</ol>
      <div className="button-row stage-controls">
        {playing || loading ? <button type="button" className="secondary" onClick={stop}><Square size={16}/> 공연 멈추기</button> :
          <button type="button" className="secondary" onClick={play}><Volume2 size={17}/> {button}</button>}
        <button type="button" className="secondary" onClick={() => change(drawPerformance(act, performance))}><Shuffle size={16}/> 다른 버전</button>
      </div>
      {audioNote && <small role="status">{audioNote}</small>}
    </div>
    <button type="button" className="icon-button stage-close" aria-label="공연 닫기" onClick={close}><X size={17}/></button>
  </aside>
}
