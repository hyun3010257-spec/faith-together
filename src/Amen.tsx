import { useEffect, useRef, useState } from 'react'
import { Headphones, Laugh, Mic2, Music2, X } from 'lucide-react'
import { amenGroups, bibleLines, dialogues, jokes } from './amen-data'
import { CharacterArt, characters, type Character, type CharacterPose } from './Characters'
import type { Mood } from './AmenArt'
import { StageCard } from './StageCard'
import { chanbitTrack } from './chanbit-track'
import { ChanbitScore } from './ChanbitScore'
import { drawPerformance, stageActs, type Performance, type StageAct } from './stage-music'
import { fetchKoreanVoice, playJokeBeat, startVoice, voiceDuration } from './korean-voice'
import { soundContext } from './ui'
import './amen.css'
export { AmenArt } from './AmenArt'

export type AmenEvent = keyof typeof amenGroups
export type Cue = { cast: Character[]; line: string; mood?: Mood; pose?: CharacterPose; citation?: string; place?: string; durationMs?: number }
const PREF = 'faith.amen.visible'
const PREF_EVENT = 'faith:amen-preference'
export const amenEnabled = () => localStorage.getItem(PREF) !== 'off'
export function setAmenEnabled(value: boolean) {
  localStorage.setItem(PREF, value ? 'on' : 'off')
  window.dispatchEvent(new Event(PREF_EVENT))
}
const take = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]
const locations = ['upper-start', 'upper-end', 'lower-start', 'lower-end', 'near-title', 'near-cards', 'between-cards', 'edge', 'near-menu', 'footer', 'near-roster', 'near-result']
let lastAppearance = -Infinity
let lastLine = ''
let previousJoke = ''
const reactionsAfter = { amen: '안 웃었양...?', thanks: '웃어 줘서 고마워요~', grow: '다음 개그도 쑥쑥 자라겠죠?', gospel: '그럼 이만 헤엄쳐 갈게요!', shalom: '아재개그도 인내가 필요합니다.', word: '다음 쪽에 새 개그를 준비할게요.' } as const
function drawJoke() {
  const joke = take(jokes.filter(item => item.id !== previousJoke))
  previousJoke = joke.id
  return joke
}
export function useMascotCue() {
  const [cue, setCue] = useState<Cue>()
  const timer = useRef<number | undefined>(undefined)
  const recent = useRef({ line: '', at: 0 })
  function clear() { window.clearTimeout(timer.current); setCue(undefined) }
  function send(next: Cue) {
    const now = Date.now()
    if (recent.current.line === next.line && now - recent.current.at < 1200) return
    recent.current = { line: next.line, at: now }
    window.clearTimeout(timer.current)
    setCue(next)
    timer.current = window.setTimeout(clear, next.durationMs ?? (next.citation ? 6500 : 4400))
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return { cue, send, clear }
}

type JokeData = (typeof jokes)[number]
function Joke({ value, audio, onDone, interrupted = false }: { value: JokeData; audio?: AudioContext; onDone?: () => void; interrupted?: boolean }) {
  const [answer, setAnswer] = useState(false)
  const revealed = useRef(false)
  const timer = useRef<number>(undefined)
  const clip = useRef<AudioBuffer>(undefined)
  const voice = useRef<AudioBufferSourceNode>(undefined)
  const stopBeat = useRef<() => void>(undefined)
  const mounted = useRef(false)
  const silenced = useRef(false)

  function speak(context: AudioContext, part: number) {
    if (!clip.current || silenced.current) return
    voice.current?.stop()
    voice.current = startVoice(context, clip.current, value.id, part, context.currentTime)
  }
  function reveal() {
    if (revealed.current) return
    window.clearTimeout(timer.current)
    revealed.current = true
    setAnswer(true)
    if (audio) speak(audio, 1)
  }
  function revealOnTap() {
    reveal()
    if (audio || stopBeat.current) return
    const context = soundContext()
    if (!context) return
    stopBeat.current = playJokeBeat(context)
    void fetchKoreanVoice(value.id).then(data => context.decodeAudioData(data.slice(0))).then(buffer => {
      if (!mounted.current) return
      clip.current = buffer
      speak(context, 1)
    }).catch(() => undefined)
  }
  useEffect(() => {
    mounted.current = true
    if (!audio) timer.current = window.setTimeout(reveal, 3000)
    else {
      stopBeat.current = playJokeBeat(audio)
      void fetchKoreanVoice(value.id).then(data => audio.decodeAudioData(data.slice(0))).then(buffer => {
        if (!mounted.current) return
        clip.current = buffer
        speak(audio, revealed.current ? 1 : 0)
        if (!revealed.current) timer.current = window.setTimeout(reveal, Math.max(3000, voiceDuration(value.id, 0) * 1000 + 140))
      }).catch(() => {
        if (mounted.current && !revealed.current) timer.current = window.setTimeout(reveal, 3000)
      })
    }
    return () => {
      mounted.current = false
      window.clearTimeout(timer.current)
      voice.current?.stop()
      stopBeat.current?.()
    }
  }, [])
  useEffect(() => {
    if (!answer || !onDone) return
    const timer = window.setTimeout(onDone, Math.max(value.durationMs - 3000, (voiceDuration(value.id, 1) + .3) * 1000))
    return () => window.clearTimeout(timer)
  }, [answer])
  useEffect(() => {
    if (!interrupted) return
    silenced.current = true
    voice.current?.stop()
    voice.current = undefined
    stopBeat.current?.()
    reveal()
  }, [interrupted])
  return <button type="button" className="amen-joke-card" aria-label={answer ? undefined : '정답 공개'} onClick={revealOnTap}>
    <CharacterArt character={value.character} mood={answer ? 'smile' : value.mood} pose={answer ? 'jump' : value.pose} />
    <span aria-live="polite"><strong>{characters[value.character][0]}</strong><span>{value.question}</span>
      {answer ? <em>{value.answer}</em> : <small>터치해서 정답 공개</small>}</span>
  </button>
}

export function MascotMessage({ cue, dismiss }: { cue?: Cue; dismiss?: () => void }) {
  if (!cue) return null
  return <aside className={`amen-panel place-${cue.place || 'edge'}`} aria-label="캐릭터 메시지">
    <div className="amen-cast">{cue.cast.map(character => <CharacterArt key={character} character={character} mood={cue.mood || 'smile'} pose={cue.pose || 'peek'} />)}</div>
    <div className="amen-speech" role="status"><strong>{cue.cast.map(character => characters[character][0]).join(' · ')}</strong>
      <p>{cue.line}</p>{cue.citation && <cite>{cue.citation}</cite>}
    </div>
    {dismiss && <button type="button" className="icon-button" aria-label="캐릭터 닫기" onClick={dismiss}><X size={17}/></button>}
  </aside>
}
const directions: Record<AmenEvent, CharacterPose> = {
  welcome: 'wave', ready: 'peek', picked: 'still', changed: 'tilt', exhausted: 'speech',
  finished: 'jump', idle: 'peek', miniStart: 'jump', miniEnd: 'wave', closing: 'wave',
}
export function AmenMascot({ event, token, silent = false, quiet = false }: { event: AmenEvent; token: string; silent?: boolean; quiet?: boolean }) {
  const [enabled, setEnabled] = useState(amenEnabled)
  const [joke, setJoke] = useState<JokeData>()
  const [performance, setPerformance] = useState<Performance>()
  const signal = useMascotCue()
  const blocked = !enabled || silent
  const latest = useRef({ blocked, cue: signal.cue, joke, performance })
  latest.current = { blocked, cue: signal.cue, joke, performance }
  useEffect(() => {
    const update = () => setEnabled(amenEnabled())
    window.addEventListener(PREF_EVENT, update)
    return () => window.removeEventListener(PREF_EVENT, update)
  }, [])
  useEffect(() => {
    if (blocked) { signal.clear(); setJoke(undefined) }
  }, [blocked])
  useEffect(() => {
    if (blocked || quiet) setPerformance(undefined)
  }, [blocked, quiet])
  useEffect(() => {
    if (blocked || document.hidden || Date.now() - lastAppearance < 60000 || Math.random() >= .15 || latest.current.joke || latest.current.performance) return
    const verse = !quiet && Math.random() < .12 ? take(bibleLines) : undefined
    const choice = verse?.text !== lastLine ? verse : undefined
    const dialogue = take(dialogues.filter(value => value.event === event && value.text !== lastLine))
    const line = choice?.text || dialogue.text
    lastLine = line
    lastAppearance = Date.now()
    signal.send({ cast: [choice ? 'word' : dialogue.character], line: choice ? `“${line}”` : line,
      pose: quiet ? 'still' : choice ? 'read' : directions[event], mood: dialogue.mood, citation: choice ? `${choice.reference} · 개역한글 (대한성서공회)` : undefined, durationMs: choice ? 6500 : dialogue.durationMs, place: take(locations) })
  }, [event, token])
  useEffect(() => {
    if (blocked || quiet) return
    let timer: number
    function schedule() {
      window.clearTimeout(timer)
      if (document.hidden) return
      timer = window.setTimeout(() => {
        if (!latest.current.blocked && !latest.current.cue && !latest.current.joke && !latest.current.performance) {
          if (Math.random() < .25) setPerformance(drawPerformance())
          else setJoke(drawJoke())
        }
        schedule()
      }, 90000 + Math.random() * 90000)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', schedule) }
  }, [blocked, quiet])
  if (blocked) return null
  if (performance && !quiet) return <StageCard key={performance.id} performance={performance} change={setPerformance} autoClose close={() => setPerformance(undefined)}/>
  if (joke && !quiet) return <aside className="amen-panel place-edge" aria-label="아재개그">
    <Joke key={joke.id} value={joke} onDone={() => {
      setJoke(undefined)
      if (Math.random() < .12) signal.send({ cast: [joke.character], line: reactionsAfter[joke.character], mood: 'awkward', pose: 'tilt' })
    }} />
    <button type="button" className="icon-button" aria-label="아재개그 닫기" onClick={() => setJoke(undefined)}><X size={17}/></button>
  </aside>
  return <MascotMessage cue={signal.cue} dismiss={signal.clear} />
}
export function JokePanel({ showRapTrack = false, suspended = false }: { showRapTrack?: boolean; suspended?: boolean }) {
  const [joke, setJoke] = useState<JokeData>()
  const [jokeAudio, setJokeAudio] = useState<AudioContext>()
  const [jokeInterrupted, setJokeInterrupted] = useState(false)
  const [performance, setPerformance] = useState<Performance>()
  const rapAudio = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    const audio = rapAudio.current
    return () => audio?.pause()
  }, [showRapTrack])
  useEffect(() => {
    if (!suspended) return
    rapAudio.current?.pause()
    setJokeInterrupted(true)
    setPerformance(undefined)
  }, [suspended])
  const icons = { yechan: Mic2, dancer: Music2, dj: Headphones }
  const acts = Object.keys(stageActs) as StageAct[]
  function openStage(act: StageAct) {
    rapAudio.current?.pause()
    setJokeInterrupted(true)
    setPerformance(drawPerformance(act, performance))
  }
  return <div hidden={suspended}>
    <section className="panel amen-jokes">
      <h2>랜덤 아재개그</h2>
      <div className="button-row">
        <button type="button" className="secondary" onClick={() => {
          rapAudio.current?.pause()
          setPerformance(undefined)
          setJokeInterrupted(false)
          setJokeAudio(soundContext())
          setJoke(drawJoke())
        }}><Laugh size={17}/> 개그 듣기</button>
        {acts.map(act => {
          const Icon = icons[act]
          return <button type="button" className="secondary" key={act} onClick={() => openStage(act)}>
            <Icon size={17}/> {characters[act][0]} {stageActs[act].title} 보기
          </button>
        })}
      </div>
      {joke && <Joke key={joke.id} value={joke} audio={jokeAudio} interrupted={jokeInterrupted}/>}
      {performance && <StageCard key={performance.id} performance={performance} change={setPerformance} close={() => setPerformance(undefined)}/>}
    </section>
    {showRapTrack && <section className="panel room-rap">
      <h2><Mic2 size={20}/> 찬빛 랩 듣기</h2>
      <p>〈{chanbitTrack.title}〉</p>
      <audio ref={rapAudio} controls preload="none" aria-label={`찬빛 랩 ${chanbitTrack.title}`}
        src={`${import.meta.env.BASE_URL}voices/${chanbitTrack.file}`} onPlay={() => { setJokeInterrupted(true); setPerformance(undefined) }}/>
      <details><summary>가사 보기</summary>
        {chanbitTrack.verses.map(verse => <p key={verse}>{verse}</p>)}
        <ChanbitScore/>
      </details>
    </section>}
  </div>
}
