import { useState } from 'react'
import { BookOpen, Users } from 'lucide-react'
import { bingoLines, bingoSquares, firstMeetingGameIds, firstMeetingGames, type FirstMeetingGame, type FirstMeetingRound } from './first-meeting'
import { gospelLessons, gospelPractice } from './gospel-study'
import './room-activities.css'

function Bingo() {
  const [marked, setMarked] = useState<number[]>([])
  const count = bingoLines.filter(line => line.every(index => marked.includes(index))).length
  return <>
    <div className="cell-bingo">
      {bingoSquares.map((label, index) => <button type="button" key={label} className="secondary" aria-pressed={marked.includes(index)}
        onClick={() => setMarked(previous => previous.includes(index) ? previous.filter(item => item !== index) : [...previous, index])}>{label}</button>)}
    </div>
    <p role="status">{count ? `${count}줄 빙고!` : `${marked.length} / 9칸 찾았어요`}</p>
    <button type="button" className="secondary" disabled={!marked.length} onClick={() => setMarked([])}>내 빙고판 초기화</button>
  </>
}

function GospelStudy() {
  const [mode, setMode] = useState<'learn' | 'quiz' | 'practice'>('learn')
  const [lessonIndex, setLessonIndex] = useState(0)
  const [practiceIndex, setPracticeIndex] = useState(0)
  const [checked, setChecked] = useState<Record<number, number>>({})
  const lesson = gospelLessons[lessonIndex]
  const practice = gospelPractice[practiceIndex]
  return <div id="cell-gospel" className="cell-learning">
    <p>핵심 내용을 읽고, 짝과 한 문장씩 연습해 봐요.</p>
    <div className="button-row">
      <button type="button" className="secondary" aria-pressed={mode === 'learn'} onClick={() => setMode('learn')}>복음 핵심 읽기</button>
      <button type="button" className="secondary" aria-pressed={mode === 'quiz'} onClick={() => setMode('quiz')}>복음 퀴즈</button>
      <button type="button" className="secondary" aria-pressed={mode === 'practice'} onClick={() => setMode('practice')}>짝과 전하는 연습</button>
    </div>
    {mode === 'practice' ? <article className="cell-activity-content">
      <h3>{practice.title}</h3><p>{practice.prompt}</p>
      <p>한 명은 친구 역할, 한 명은 대답하는 역할이에요. 한 번씩 바꿔 보세요.</p>
      <details key={practiceIndex}><summary>예시 대답 보기</summary><p>{practice.example}</p></details>
      <button type="button" className="secondary" onClick={() => setPracticeIndex((practiceIndex + 1) % gospelPractice.length)}>다음 연습 상황</button>
    </article> : <article className="cell-activity-content">
      <h3>{lesson.title}</h3>
      {mode === 'learn' ? <><p>{lesson.summary}</p><p className="cell-activity-prompt">{lesson.prompt}</p></> :
        <><p>{lesson.check}</p><div className="button-row">
          {lesson.options.map((option, index) => <button type="button" className="secondary" key={option}
            aria-pressed={checked[lessonIndex] === index} onClick={() => setChecked({ ...checked, [lessonIndex]: index })}>{option}</button>)}
        </div>
        {checked[lessonIndex] !== undefined && <p role="status">
          <strong>{checked[lessonIndex] === lesson.correct ? '맞았어요. ' : '말씀의 뜻을 다시 함께 볼까요? '}</strong>{lesson.summary}
        </p>}</>}
      <a href={lesson.link} target="_blank" rel="noreferrer">{lesson.verse} 읽기</a>
      <div className="button-row cell-activity-nav">
        <button type="button" className="secondary" disabled={!lessonIndex} onClick={() => setLessonIndex(lessonIndex - 1)}>이전</button>
        <span>{lessonIndex + 1} / {gospelLessons.length}</span>
        <button type="button" className="secondary" disabled={lessonIndex === gospelLessons.length - 1} onClick={() => setLessonIndex(lessonIndex + 1)}>다음</button>
      </div>
    </article>}
    <a href="https://evangelismexplosion.org/resources/" target="_blank" rel="noreferrer">전도폭발 공식 자료 더 보기</a>
  </div>
}

export function RoomActivities({ round, disabled, change }: {
  round?: FirstMeetingRound; disabled: boolean; change: (activity: FirstMeetingGame) => Promise<void>
}) {
  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [gospelOpen, setGospelOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const current = round && firstMeetingGames[round.activity]

  async function select(activity: FirstMeetingGame) {
    if (disabled || pending) return
    setPending(true)
    setError(false)
    try { await change(activity) } catch { setError(true) }
    finally { setPending(false) }
  }

  return <div className="room-activities">
    <section className="panel room-activity welcome-activity">
      <h2><button type="button" className="plain activity-toggle" aria-expanded={welcomeOpen} aria-controls="cell-welcome"
        onClick={() => setWelcomeOpen(!welcomeOpen)}><Users size={21} aria-hidden="true"/> 2027 새 셀 첫 만남</button></h2>
      <p>{current ? `방에서 함께 보는 활동 · ${current.name}` : '서로의 이름을 부르고 공통점을 찾아봐요.'}</p>
      {welcomeOpen && <div id="cell-welcome">
        <div className="cell-activity-buttons">
          {firstMeetingGameIds.map(id => <button type="button" className="secondary" key={id}
            aria-pressed={round?.activity === id} disabled={disabled || pending || round?.activity === id}
            onClick={() => void select(id)}>{firstMeetingGames[id].name}</button>)}
        </div>
        {current && round && <article className="cell-activity-content" aria-label="현재 첫 만남 활동">
          <div aria-live="polite">
            <h3>{current.name}</h3><p>{current.description}</p>
            <p className="cell-activity-prompt">{current.prompts[round.step]}</p>
          </div>
          {round.activity === 'bingo' && <Bingo/>}
          <button type="button" className="secondary" disabled={disabled || pending}
            onClick={() => void select(round.activity)}>다음 첫 만남 카드</button>
        </article>}
        {!current && <p className="muted">한 사람이 활동을 고르면 같은 질문을 함께 볼 수 있어요.</p>}
        {disabled && <p className="muted">지금은 방 연결이나 진행 중인 활동이 끝나기를 기다리고 있어요.</p>}
        {error && <p className="notice" role="alert">카드를 바꾸지 못했어요. 연결 상태를 확인하고 다시 눌러 주세요.</p>}
      </div>}
    </section>
    <section className="panel room-activity gospel-activity">
      <h2><button type="button" className="plain activity-toggle" aria-expanded={gospelOpen} aria-controls="cell-gospel"
        onClick={() => setGospelOpen(!gospelOpen)}><BookOpen size={21} aria-hidden="true"/> 복음 함께 배우기</button></h2>
      <p>은혜부터 믿음까지, 복음을 읽고 자기 말로 전해 봐요.</p>
      {gospelOpen && <GospelStudy/>}
    </section>
  </div>
}
