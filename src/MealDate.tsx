import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Shuffle } from 'lucide-react'
import { mealOption, type MealPlan } from './meal-roulette'
import { MealShareImage } from './MealShareImage'

const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const pad = (value: number) => String(value).padStart(2, '0')
const monthOf = (iso?: string) => {
  const date = iso ? new Date(`${iso}T12:00:00`) : new Date()
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function MealDate({ plan, roomName, connected, saveDate, saveLocation }: {
  plan?: MealPlan; roomName: string; connected: boolean; saveDate: (date: string) => Promise<void>
  saveLocation: (location: string) => Promise<void>
}) {
  const [month, setMonth] = useState(() => monthOf(plan?.date))
  const [draft, setDraft] = useState<string>()
  const [mode, setMode] = useState<'direct' | 'roulette'>('direct')
  const [candidates, setCandidates] = useState<string[]>([])
  const [current, setCurrent] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [locationDraft, setLocationDraft] = useState<string>()
  const [savingLocation, setSavingLocation] = useState(false)
  const [locationError, setLocationError] = useState(false)
  const active = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const date = draft ?? plan?.date ?? ''
  const year = month.getFullYear()
  const monthNumber = month.getMonth()
  const days = new Date(year, monthNumber + 1, 0).getDate()
  const menu = plan?.menu && mealOption(plan.menu.result, plan).name
  const outing = plan?.outing && mealOption(plan.outing.result, plan).name
  const location = plan?.location ?? ''
  const locationInput = locationDraft ?? location
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function pick(day: string) {
    if (mode === 'direct') setDraft(day)
    else setCandidates(list => list.includes(day) ? list.filter(item => item !== day) : [...list, day].sort())
  }

  async function commit(day: string) {
    setError(false)
    try { await saveDate(day); setDraft(undefined) }
    catch { setError(true) }
    finally {
      active.current = false
      setBusy(false)
      setCurrent(undefined)
    }
  }

  function submitDirect() {
    if (!connected || active.current || !date || date === plan?.date) return
    active.current = true
    setBusy(true)
    void commit(date)
  }

  function spin() {
    if (!connected || active.current || candidates.length < 2) return
    active.current = true
    setBusy(true)
    setError(false)
    const winner = candidates[Math.floor(Math.random() * candidates.length)]
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) { void commit(winner); return }
    let step = 0
    function tick() {
      if (step === 11) { void commit(winner); return }
      setCurrent(candidates[step % candidates.length])
      timer.current = window.setTimeout(tick, 52 + step * step * 3)
      step++
    }
    tick()
  }

  async function submitLocation() {
    if (!connected || savingLocation || locationInput.trim() === location) return
    setSavingLocation(true)
    setLocationError(false)
    try { await saveLocation(locationInput.trim()); setLocationDraft(undefined) }
    catch { setLocationError(true) }
    finally { setSavingLocation(false) }
  }

  return <section className="meal-calendar" aria-labelledby="meal-calendar-title">
    <h3 id="meal-calendar-title"><CalendarDays size={18} aria-hidden="true"/> 함께 갈 날짜</h3>
    <div className="button-row meal-modes">
      <button type="button" className="secondary" aria-pressed={mode === 'direct'} disabled={busy} onClick={() => setMode('direct')}>날짜 직접 선택</button>
      <button type="button" className="secondary" aria-pressed={mode === 'roulette'} disabled={busy} onClick={() => setMode('roulette')}>날짜 룰렛</button>
    </div>
    <div className="meal-calendar-grid">
      <div className="meal-calendar-month">
        <button type="button" className="icon-button" aria-label="이전 달" disabled={busy}
          onClick={() => setMonth(new Date(year, monthNumber - 1, 1))}><ChevronLeft size={18}/></button>
        <strong aria-live="polite">{year}년 {monthNumber + 1}월</strong>
        <button type="button" className="icon-button" aria-label="다음 달" disabled={busy}
          onClick={() => setMonth(new Date(year, monthNumber + 1, 1))}><ChevronRight size={18}/></button>
      </div>
      <div className="meal-calendar-days">
        {weekdays.map(day => <small key={day}>{day}</small>)}
        {Array.from({ length: month.getDay() }, (_, index) => <i key={`empty-${index}`} aria-hidden="true"/>)}
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1
          const iso = `${year}-${pad(monthNumber + 1)}-${pad(day)}`
          return <button type="button" className="secondary" key={iso} aria-label={`${year}년 ${monthNumber + 1}월 ${day}일`}
            aria-pressed={mode === 'direct' ? date === iso : candidates.includes(iso)} data-rolling={current === iso || undefined}
            disabled={busy} onClick={() => pick(iso)}>{day}</button>
        })}
      </div>
    </div>
    {mode === 'direct' ? <form className="meal-date" onSubmit={event => { event.preventDefault(); submitDirect() }}>
      <label>함께 갈 날짜<input type="date" value={date} onChange={event => {
        setDraft(event.target.value)
        if (event.target.value) setMonth(monthOf(event.target.value))
      }} required disabled={busy}/></label>
      <button type="submit" className="secondary" disabled={!connected || busy || !date || date === plan?.date}>날짜 저장</button>
    </form> : <>
      <p>{current ? `고르는 중 · ${current}` : '함께 가능한 날짜를 두 개 이상 골라요.'}</p>
      <div className="button-row">
        {candidates.map(day => <button type="button" className="secondary" key={day} disabled={busy}
          aria-label={`${day} 후보 빼기`} onClick={() => pick(day)}>{day} ×</button>)}
      </div>
      <button type="button" className="primary" disabled={!connected || busy || candidates.length < 2}
        onClick={spin}><Shuffle size={17}/> 날짜 룰렛 돌리기</button>
    </>}
    {plan?.date && <p role="status">정한 날짜 · <time dateTime={plan.date}>{plan.date}</time></p>}
    {error && <p className="notice" role="alert">날짜를 저장하지 못했어요. 다시 시도해 주세요.</p>}
    <form className="meal-date" onSubmit={event => { event.preventDefault(); void submitLocation() }}>
      <label>모임 장소 (선택)<input value={locationInput} maxLength={80} placeholder="예: 교회 1층 카페" disabled={savingLocation}
        onChange={event => setLocationDraft(event.target.value)}/></label>
      <button type="submit" className="secondary" disabled={!connected || savingLocation || locationInput.trim() === location}>장소 저장</button>
    </form>
    {location && <p role="status">정한 장소 · {location}</p>}
    {locationError && <p className="notice" role="alert">장소를 저장하지 못했어요. 다시 시도해 주세요.</p>}
    {plan?.date && <MealShareImage key={JSON.stringify([roomName, plan.date, menu, outing, location])}
      roomName={roomName} date={plan.date} menu={menu} outing={outing} location={location}/>}
  </section>
}
