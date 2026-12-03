import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CalendarDays, Coffee, Shuffle, Utensils } from 'lucide-react'
import { mealIds, mealMenu, mealSpinMs, rouletteOptions, type MealChoice, type MealId, type MealMode, type MealPlan } from './meal-roulette'
import './meal-roulette.css'

function MealPhoto({ meal }: { meal: MealId }) {
  return <img src={`${import.meta.env.BASE_URL}meals/${meal}.jpg`} alt="" width="400" height="270" loading="lazy"/>
}

function MealWheel({ candidates, result, delay }: { candidates: MealChoice[]; result?: MealChoice; delay: number }) {
  const [spinDelay] = useState(delay)
  const slice = 360 / candidates.length
  const index = result ? candidates.indexOf(result) : -1
  const style = {
    background: candidates.length === 1 ? rouletteOptions[candidates[0]].color :
      `conic-gradient(from ${-slice / 2}deg, ${candidates.map((id, i) => `${rouletteOptions[id].color} ${i * slice}deg ${(i + 1) * slice}deg`).join(', ')})`,
    '--meal-angle': `${(720 - Math.max(index, 0) * slice) + 360}deg`,
    '--meal-duration': `${mealSpinMs}ms`,
    '--meal-delay': `${-spinDelay}ms`,
  } as CSSProperties
  return <div className="meal-wheel-wrap" aria-hidden="true">
    <div className="meal-pointer"/>
    <div className="meal-wheel" data-spun={index >= 0} style={style}>
      {candidates.map((id, i) => <span key={id} style={{ '--meal-label-angle': `${i * slice}deg` } as CSSProperties}>{rouletteOptions[id].name}</span>)}
      <div className="meal-wheel-hub"><Utensils size={22}/></div>
    </div>
  </div>
}

export function MealRoulette({ plan, offset, connected, roll, saveDate }: {
  plan?: MealPlan; offset: number; connected: boolean
  roll: (mode: MealMode, candidates: MealChoice[]) => Promise<void>; saveDate: (date: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<MealMode>('menu')
  const [selected, setSelected] = useState<MealId[]>(mealIds)
  const [, setClockTick] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const [date, setDate] = useState<string>()
  const [datePending, setDatePending] = useState(false)
  const [dateError, setDateError] = useState(false)
  const submitting = useRef(false)
  const round = plan?.[mode]
  const revision = `${mode}-${round?.revision ?? 0}`
  const draftDate = date ?? plan?.date ?? ''
  const available: MealChoice[] = mode === 'menu' ? mealIds : ['food', 'cafe']
  const candidates = mode === 'menu' ? available.filter(id => selected.includes(id as MealId)) : available
  const elapsed = round ? Math.max(0, Date.now() + offset - round.startedAt) : 0
  const spinning = !!round && elapsed < mealSpinMs
  const roundMeals = round && available.filter(id => round.candidates[id])
  const showingRound = !!roundMeals?.length && (spinning ||
    (roundMeals.length === candidates.length && roundMeals.every(id => candidates.includes(id))))
  const wheelMeals = showingRound ? roundMeals : candidates

  useEffect(() => {
    const timers = [plan?.menu, plan?.outing].flatMap(value => {
      const remaining = value ? value.startedAt + mealSpinMs - Date.now() - offset : 0
      return remaining > 0 ? [window.setTimeout(() => setClockTick(tick => tick + 1), remaining + 15)] : []
    })
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [plan?.menu?.startedAt, plan?.outing?.startedAt, offset])
  const summary = (['menu', 'outing'] as const).flatMap(kind => {
    const value = plan?.[kind]
    if (!value) return []
    const label = kind === 'menu' ? '음식 메뉴' : '음식 vs 카페'
    return [value.startedAt + mealSpinMs > Date.now() + offset
      ? `${label} 고르는 중…` : `${label} · ${rouletteOptions[value.result].name}`]
  })

  async function spin() {
    if (!connected || spinning || submitting.current || candidates.length < 2) return
    submitting.current = true
    setPending(true)
    setError(false)
    try { await roll(mode, candidates) } catch { setError(true) }
    finally { submitting.current = false; setPending(false) }
  }

  async function submitDate() {
    if (!connected || datePending || !draftDate || draftDate === plan?.date) return
    setDatePending(true)
    setDateError(false)
    try { await saveDate(draftDate); setDate(undefined) }
    catch { setDateError(true) }
    finally { setDatePending(false) }
  }

  return <section className="panel meal-roulette">
    <h2><button type="button" className="plain activity-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
      <Utensils size={21} aria-hidden="true"/> 일용한 양식 정하기
    </button></h2>
    <p className="meal-summary" aria-live="polite">{summary.length ? summary.join(' / ') : '먹을 메뉴나 카페를 함께 골라요.'}
      {!open && plan?.date && ` · ${plan.date}`}</p>
    {open && <>
      <div className="button-row meal-modes">
        <button type="button" className="secondary" aria-pressed={mode === 'menu'} onClick={() => setMode('menu')}>메뉴 고르기</button>
        <button type="button" className="secondary" aria-pressed={mode === 'outing'} onClick={() => setMode('outing')}>음식 vs 카페</button>
      </div>
      <p>{mode === 'menu' ? '먹고 싶은 후보를 두 가지 이상 골라요.' : '식사할지, 카페에 갈지 정해요.'} 한 사람이 돌리면 모두가 같은 결과를 봐요.</p>
      {mode === 'menu' && <div className="meal-candidates" role="group" aria-label="메뉴 후보">
        {mealIds.map(id => <button key={id} type="button" className="secondary" aria-pressed={selected.includes(id)} disabled={spinning || pending}
          onClick={() => setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])}>
          <MealPhoto meal={id}/><strong>{mealMenu[id].name}</strong>
        </button>)}
      </div>}
      <div className="meal-roll">
        {!!wheelMeals?.length && <MealWheel key={showingRound ? revision : mode} candidates={wheelMeals}
          result={showingRound ? round?.result : undefined} delay={Math.min(elapsed, mealSpinMs)}/>}
        <div>
          <button type="button" className="primary" disabled={!connected || spinning || pending || candidates.length < 2}
            onClick={() => void spin()}><Shuffle size={17} aria-hidden="true"/> {spinning ? '고르는 중…' : mode === 'menu' ? '음식 룰렛 돌리기' : '음식·카페 룰렛 돌리기'}</button>
          <div role="status">
            {round && !spinning && <figure className="meal-result"><figcaption>{mode === 'menu' ? '오늘의 메뉴' : '오늘 갈 곳'} <strong>{rouletteOptions[round.result].name}</strong></figcaption>
              {mode === 'menu' ? <MealPhoto meal={round.result as MealId}/> : round.result === 'cafe' ? <Coffee size={30} aria-hidden="true"/> : <Utensils size={30} aria-hidden="true"/>}
            </figure>}
            {spinning && <p>어떤 결과가 나올까요?</p>}
          </div>
          {error && <p className="notice" role="alert">룰렛을 돌리지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.</p>}
        </div>
      </div>
      <form className="meal-date" onSubmit={event => { event.preventDefault(); void submitDate() }}>
        <label><CalendarDays size={17} aria-hidden="true"/> 함께 갈 날짜
          <input type="date" value={draftDate} onChange={event => setDate(event.target.value)} required disabled={datePending}/>
        </label>
        <button type="submit" className="secondary" disabled={!connected || datePending || !draftDate || draftDate === plan?.date}>날짜 저장</button>
        {plan?.date && <p role="status">정한 날짜 · <time dateTime={plan.date}>{plan.date}</time></p>}
        {dateError && <p className="notice" role="alert">날짜를 저장하지 못했어요. 다시 시도해 주세요.</p>}
      </form>
      {mode === 'menu' && <details className="meal-credits"><summary>음식 사진 출처</summary><ul>
        {mealIds.map(id => {
          const { name, author, file, license, licensePath } = mealMenu[id]
          return <li key={id}><a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`} target="_blank" rel="noreferrer">{name} · {author}</a>
            {' · '}{licensePath ? <a href={`https://creativecommons.org/${licensePath}/`} target="_blank" rel="noreferrer">{license}</a> : license} · 크기 조정
          </li>
        })}
      </ul></details>}
    </>}
  </section>
}
