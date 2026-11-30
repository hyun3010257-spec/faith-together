import { useRef, useState } from 'react'
import { ChevronDown, Clock3, Download, Settings2, Upload } from 'lucide-react'
import Papa from 'papaparse'
import { advance, bank, roomCards, cards, eligible, levels, modes, removeMember, resetRound, reveal, timerTypes,
  type Card, type Level, type Question, type Room, type Settings, type Timer, type TimerType } from './game'
import { changeRoom, eraseRoom, node, remove } from './firebase'
import { useClock } from './ui'

export function TimerDisplay({ timer, offset }: { timer?: Timer; offset: number }) {
  const time = useClock()
  if (!timer) return null
  const seconds = Math.ceil(Math.max(0, timer.end ? timer.end - time - offset : timer.left) / 1000)
  return <span className="timer"><small><Clock3 size={13} /> {timerTypes[timer.kind]}</small>
    <strong role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong></span>
}

type Props = {
  room: Room; code: string; now: number; disabled: boolean; bank: Question[]; queue: Record<string, true>;
  presence: Record<string, unknown>; offlineFor: (uid: string) => number;
  edit: (apply: (room: Room) => Room) => Promise<void>; run: (task: () => Promise<unknown>) => Promise<void>; leave: () => void;
}
const newQuestion = (): Question => ({ id: '', card: 'grateful', text: '', level: 'normal', active: true, special: false, source: 'custom' })
const safeId = /^[a-zA-Z0-9_-]{1,70}$/
const forbiddenIds = ['__proto__', 'constructor', 'prototype']
const validQuestionId = (id: unknown): id is string => typeof id === 'string' && safeId.test(id) && !forbiddenIds.includes(id)
const columns = ['id', 'card', 'text', 'level', 'active', 'special', 'source']
function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function Admin({ code, room, now, disabled, bank: rows, queue, presence, offlineFor, edit, run, leave }: Props) {
  const [kind, setKind] = useState<TimerType>('pick')
  const [directId, setDirectId] = useState('')
  const [next, setNext] = useState('')
  const [draft, setDraft] = useState<Question>(newQuestion)
  const [manageCard, setManageCard] = useState<Card>('grateful')
  const [chosen, setChosen] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const { game, settings } = room
  const cardIds = roomCards(room)
  const playing = game.status === 'playing'
  const upcoming = game.order?.length ? game.order : Object.keys(room.members)
  const updateSettings = (patch: Partial<Settings>) => void edit(latest => ({ ...latest, settings: { ...latest.settings, ...patch } }))
  const updateGame = (apply: (latest: Room) => Room) => void edit(latest => apply(latest))
  function timer(mode: 'start' | 'stop' | 'extend' | 'reset') {
    // Use the offset from the RTDB connection and take a fresh wall-clock reading.
    const at = now
    updateGame(latest => {
      const old = latest.timer
      const duration = latest.settings.durations[kind] * 1000
      const left = old?.kind === kind ? Math.max(0, old.end ? old.end - at : old.left) : duration
      if (mode === 'stop') return { ...latest, timer: { kind, left, end: 0 } }
      if (mode === 'reset') return { ...latest, timer: { kind, left: duration, end: 0 } }
      if (mode === 'extend') return { ...latest, timer: { kind, left: old?.end ? 0 : left + 30000, end: old?.end ? at + left + 30000 : 0 } }
      return { ...latest, timer: { kind, left: 0, end: at + (left || duration) } }
    })
  }
  function saveQuestion() {
    const record = { ...draft, text: draft.text.trim(), id: draft.id || `custom-${crypto.randomUUID()}` }
    if (!record.text || record.text.length > 300) return
    updateGame(latest => ({ ...latest, questions: { ...latest.questions, [record.id]: record } }))
    setChosen('')
    setDraft(newQuestion())
  }
  function importQuestions(upload: File) {
    void run(async () => {
      if (upload.size > 1024 * 1024) throw new Error('1MB 이하의 질문 파일을 선택해 주세요.')
      const text = (await upload.text()).replace(/^\uFEFF/, '')
      let records: unknown
      if (/\.csv$/i.test(upload.name)) {
        const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: 'greedy' })
        if (result.errors.length) throw new Error('CSV 열이나 줄을 확인해 주세요.')
        records = result.data
      } else {
        try { records = JSON.parse(text) } catch { throw new Error('JSON 파일 형식을 확인해 주세요.') }
      }
      if (!Array.isArray(records) || !records.length || records.length > 250) throw new Error('한 번에 질문 1~250개를 가져올 수 있어요.')
      const valid: Record<string, Question> = {}
      for (const raw of records) {
        if (!raw || typeof raw !== 'object' || !cardIds.includes(raw.card) || !Object.keys(levels).includes(raw.level) ||
          typeof raw.text !== 'string' || !raw.text.trim() || raw.text.trim().length > 300) throw new Error('질문의 카드, 난이도 또는 내용을 확인해 주세요.')
        const id = raw.id || `custom-${crypto.randomUUID()}`
        if (!validQuestionId(id) || valid[id]) throw new Error('질문 ID에 사용할 수 없는 문자나 중복이 있어요.')
        if (![true, false, 'true', 'false'].includes(raw.active) || ![true, false, 'true', 'false'].includes(raw.special)) {
          throw new Error('active와 special은 true 또는 false여야 해요.')
        }
        valid[id] = { id, card: raw.card, level: raw.level, text: raw.text.trim(), active: raw.active === true || raw.active === 'true',
          special: raw.special === true || raw.special === 'true', source: 'custom' }
      }
      await changeBank(valid)
    })
  }
  async function changeBank(records: Record<string, Question>) {
    // Call the transaction directly because the caller already owns the busy state.
    await changeRoom(code, latest => {
      const originals = new Map(bank(latest).map(q => [q.id, q]))
      const additions = Object.fromEntries(Object.entries(records).map(([id, q]) => [id, { ...q, source: originals.get(id)?.source || q.source }]))
      return { ...latest, questions: { ...latest.questions, ...additions } }
    })
  }
  return <details className="panel admin">
    <summary><Settings2 size={21} /><strong>진행자 도구</strong><ChevronDown className="chevron" size={20} /></summary>
    <fieldset disabled={disabled} className="admin-body">
      <section><h3>모임 관리</h3>
        <div className="button-row">
          <button className="secondary" onClick={() => updateSettings({ locked: !settings.locked })}>{settings.locked ? '입장 잠금 해제' : '모임방 입장 잠금'}</button>
          {playing && <><button className="secondary" onClick={() => updateGame(latest => {
            const paused = !latest.game.paused
            let timer = latest.timer
            if (timer && paused && timer.end) {
              timer = { ...timer, left: Math.max(0, timer.end - now), end: 0, resume: timer.end > now }
            } else if (timer && !paused && timer.resume) {
              timer = { ...timer, end: now + timer.left, left: 0, resume: false }
            }
            return { ...latest, timer, game: { ...latest.game, rev: latest.game.rev + 1, paused } }
          })}>{game.paused ? '모임 재개' : '일시정지'}</button>
            <button className="secondary" onClick={() => { if (confirm('현재 차례를 취소하고 새 라운드를 시작할까요?')) { const seed = Math.random(); updateGame(latest => resetRound(latest, seed)) } }}>라운드 초기화</button></>}
          {game.status !== 'ended' && <button className="danger" onClick={() => {
            if (confirm('모임을 종료하고 마무리 화면으로 이동할까요?')) updateGame(latest => ({ ...latest, timer: undefined, settings: { ...latest.settings, locked: true },
              game: { ...latest.game, rev: latest.game.rev + 1, status: 'ended' } }))
          }}>모임 종료</button>}
          <button className="danger" disabled={!settings.locked || game.status !== 'ended'} onClick={() => {
            if (confirm('이 모임방과 관련 데이터를 삭제할까요? 이 작업은 되돌릴 수 없어요.')) void run(async () => { await eraseRoom(code, room); leave() })
          }}>모임방 삭제</button>
        </div>
      </section>
      <section><h3>참여자</h3><p className="muted">입장 잠금이 풀려 있으면 참여 링크를 공유해 새 지체를 초대할 수 있어요. 진행 도중 들어온 지체는 다음 라운드부터 참여해요.</p>
        <ul className="roster admin-roster">{Object.entries(room.members).map(([id, member]) => <li key={id}><span className="member-name">{member.name}</span>
          <span className="presence"><i className={presence[id] ? 'status-dot online' : 'status-dot'} />{presence[id] ? '접속' : '오프라인'}</span>
          {id !== room.host && <button className="danger" onClick={() => {
            if (confirm(`${member.name}님을 내보낼까요?`)) { const seed = Math.random(); updateGame(latest => removeMember(latest, id, seed)) }
          }}>내보내기</button>}</li>)}</ul>
        <h4>함께 나눌래요</h4>
        {Object.keys(queue).some(id => room.members[id]) ? <ul className="roster">{Object.keys(queue).filter(id => room.members[id]).map(id => <li key={id}>{room.members[id].name}<button className="secondary" onClick={() => void run(() => remove(node(`queue/${code}/${id}`)))}>확인 완료</button></li>)}</ul> : <p className="muted">대기 중인 참여자가 없어요.</p>}
      </section>
      <section><h3>차례와 질문 설정</h3><div className="form-grid">
        <label>참여 순서<select value={settings.mode} onChange={e => {
          const mode = e.target.value as keyof typeof modes
          const seed = Math.random()
          updateGame(latest => {
            const changed = { ...latest, settings: { ...latest.settings, mode } }
            if (latest.game.awaiting != null) return advance(changed, latest.game.awaiting, seed, undefined, false)
            if (latest.game.status !== 'playing') return changed
            const game = latest.game
            if (mode === 'open' && !game.question) {
              return { ...changed, game: { ...game, rev: game.rev + 1, current: '', order: Object.keys(latest.members) } }
            }
            if (mode !== 'open' && !game.current) {
              const order = (game.order || []).filter(id => latest.members[id])
              const current = order[mode === 'random' ? Math.floor(seed * order.length) : 0] || latest.host
              return { ...changed, game: { ...game, rev: game.rev + 1, current, order: order.filter(id => id !== current) } }
            }
            return changed
          })
        }}>{!(settings.mode in modes) && <option value={settings.mode} disabled>이전 진행 방식</option>}{Object.entries(modes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>질문 난이도<select value={settings.level} onChange={e => updateSettings({ level: e.target.value as Settings['level'] })}><option value="all">모든 난이도</option>{Object.entries(levels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>차례당 질문 변경권<select value={settings.passes} onChange={e => updateSettings({ passes: Number(e.target.value) })}>{Array.from({ length: 6 }, (_, n) => <option key={n} value={n}>{n}회</option>)}</select></label>
        <label>최대 참여 인원<input type="number" min={2} max={80} defaultValue={settings.limit} onBlur={e => {
          const limit = e.target.valueAsNumber
          if (Number.isInteger(limit) && limit >= Math.max(2, Object.keys(room.members).length) && limit <= 80) updateSettings({ limit })
          else e.target.value = String(settings.limit)
        }} /></label>
      </div><div className="check-row spaced">{cardIds.map(card => <label key={card}><input type="checkbox" checked={settings.cards[card] ?? true} onChange={e => updateSettings({ cards: { ...settings.cards, [card]: e.target.checked } })} />{cards[card][0]} <small>({eligible(room, card).length}개 가능)</small></label>)}</div></section>
      {playing && <section><h3>현재 차례</h3>
        {(game.question || game.event) && <p>{(game.event || game.question)?.text}</p>}
        {game.current && <button className="secondary spaced" onClick={() => {
          const seed = Math.random()
          updateGame(latest => latest.game.rev === game.rev ? advance(latest, false, seed, undefined, false) : latest)
        }}>강제 다음 카드 진행</button>}
        {game.event ? <button className="primary" onClick={() => updateGame(latest => ({ ...latest, timer: undefined, game: { ...latest.game, event: undefined, rev: latest.game.rev + 1 } }))}>모두의 질문 끝내기</button> : <>
          <div className="button-row">
            <label className="inline-label">다음 참여자<select value={next} onChange={e => setNext(e.target.value)}><option value="">선택해 주세요</option>{upcoming.filter(id => room.members[id]).map(id => <option key={id} value={id}>{room.members[id].name}</option>)}</select></label>
            <button className="secondary" disabled={!next} onClick={() => {
              const seed = Math.random()
              updateGame(latest => advance(latest, latest.game.awaiting ?? false, seed, next, false, true))
              setNext('')
            }}>{game.awaiting == null ? '선택한 참여자로 넘기기' : '다음 차례 확정'}</button>
            <button className="secondary" disabled={!!presence[game.current] || offlineFor(game.current) < 20000} onClick={() => {
              const seed = Math.random()
              updateGame(latest => game.rev === latest.game.rev ? advance(latest, false, seed, undefined, false) : latest)
            }}>오프라인 참여자 건너뛰기</button>
          </div>
          <div className="button-row spaced"><label className="inline-label">질문 선택<select value={directId} onChange={e => setDirectId(e.target.value)}><option value="">질문을 선택해 주세요</option>{eligible(room).map(q => <option key={q.id} value={q.id}>{q.text}</option>)}</select></label>
            <button className="secondary" disabled={!directId || game.paused || game.awaiting != null} onClick={() => {
              updateGame(latest => { const question = eligible(latest).find(q => q.id === directId); return question ? reveal(latest, question) : latest })
              setDirectId('')
            }}>이 질문 공개</button>
          </div>
        </>}
      </section>}
      <section><h3>타이머</h3><div className="form-grid">{Object.entries(timerTypes).map(([key, label]) => <label key={key}>{label} (초)
        <input type="number" min={5} max={1800} defaultValue={settings.durations[key as TimerType]} onBlur={e => {
          const seconds = e.target.valueAsNumber
          if (seconds >= 5 && seconds <= 1800 && Number.isInteger(seconds)) updateSettings({ durations: { ...settings.durations, [key]: seconds } })
          else e.target.value = String(settings.durations[key as TimerType])
        }} /></label>)}</div><div className="button-row spaced">
        <select aria-label="제어할 타이머" value={kind} onChange={e => setKind(e.target.value as TimerType)}>{Object.entries(timerTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        <button className="secondary" disabled={!playing || game.paused} onClick={() => timer('start')}>시작</button><button className="secondary" disabled={!playing} onClick={() => timer('stop')}>정지</button>
        <button className="secondary" disabled={!playing} onClick={() => timer('extend')}>30초 연장</button><button className="secondary" disabled={!playing} onClick={() => timer('reset')}>초기화</button>
      </div></section>
      <section><h3>모두의 질문</h3><div className="button-row">
        <label><input type="checkbox" checked={settings.events} onChange={e => updateSettings({ events: e.target.checked })} /> 자동 실행</label>
        <label className="inline-label">실행 간격 (나눔 횟수)<input type="number" min={1} max={30} defaultValue={settings.every} onBlur={e => {
          const every = e.target.valueAsNumber
          if (Number.isInteger(every) && every >= 1 && every <= 30) updateSettings({ every })
          else e.target.value = String(settings.every)
        }} /></label>
        <button className="secondary" disabled={!playing || !!game.event || !eligible(room, undefined, true).length} onClick={() => {
          const seed = Math.random()
          updateGame(latest => {
            if (latest.game.event) return latest
            const options = eligible(latest, undefined, true)
            const event = options[Math.floor(seed * options.length)]
            return event ? { ...latest, timer: undefined, game: { ...latest.game, rev: latest.game.rev + 1, event, used: { ...latest.game.used, [event.id]: true } } } : latest
          })
        }}>지금 실행</button>
      </div>{!eligible(room, undefined, true).length && <p className="muted">모두의 질문을 다 사용했어요.</p>}</section>
      <section><h3>질문 관리</h3><div className="counts">{cardIds.map(card => {
        const list = rows.filter(q => q.card === card && !q.special)
        return <span key={card}>{cards[card][0]} <strong>{list.filter(q => game.used?.[q.id]).length}/{list.length}</strong></span>
      })}</div>
      <div className="button-row spaced">
        <button className="secondary" onClick={() => file.current?.click()}><Upload size={15} /> 가져오기</button>
        <input ref={file} hidden type="file" accept=".json,.csv,application/json,text/csv" onChange={e => { const upload = e.target.files?.[0]; if (upload) importQuestions(upload); e.target.value = '' }} />
        <button className="secondary" onClick={() => download('faith-questions.json', JSON.stringify(rows, null, 2), 'application/json')}><Download size={15} /> JSON</button>
        <button className="secondary" onClick={() => download('faith-questions.csv', '\uFEFF' + Papa.unparse(rows, { columns, escapeFormulae: true }), 'text/csv;charset=utf-8')}><Download size={15} /> CSV</button>
        <button className="secondary" onClick={() => { if (confirm('사용 기록을 초기화하면 이미 나온 질문도 다시 나올 수 있어요. 계속할까요?')) updateGame(latest => ({ ...latest, game: { ...latest.game, rev: latest.game.rev + 1, used: latest.game.question ? { [latest.game.question.id]: true, ...(latest.game.event ? { [latest.game.event.id]: true } : {}) } : latest.game.event ? { [latest.game.event.id]: true } : undefined } })) }}>사용 기록 초기화</button>
      </div>
      <div className="form">
        <label>카드로 찾기<select value={manageCard} onChange={e => setManageCard(e.target.value as Card)}>{cardIds.map(card => <option key={card} value={card}>{cards[card][0]}</option>)}</select></label>
        <label>편집할 질문<select value={chosen} onChange={e => { setChosen(e.target.value); setDraft(rows.find(q => q.id === e.target.value) || { ...newQuestion(), card: manageCard }) }}>
          <option value="">새 질문</option>{rows.filter(q => q.card === manageCard).map(q => <option key={q.id} value={q.id}>{q.source === 'default' ? '[기본]' : '[사용자]'} {q.text}</option>)}</select></label>
        <label>질문 내용<textarea maxLength={300} value={draft.text} onChange={e => setDraft({ ...draft, text: e.target.value })} /></label>
        <div className="form-grid"><label>카드<select value={draft.card} onChange={e => setDraft({ ...draft, card: e.target.value as Card })}>{cardIds.map(card => <option key={card} value={card}>{cards[card][0]}</option>)}</select></label>
        <label>난이도<select value={draft.level} onChange={e => setDraft({ ...draft, level: e.target.value as Level })}>{Object.entries(levels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></div>
        <div className="check-row"><label><input type="checkbox" checked={draft.active} onChange={e => setDraft({ ...draft, active: e.target.checked })} /> 활성화</label><label><input type="checkbox" checked={draft.special} onChange={e => setDraft({ ...draft, special: e.target.checked })} /> 모두의 질문</label></div>
        <div className="button-row"><button className="primary" disabled={!draft.text.trim()} onClick={saveQuestion}>질문 저장</button>
          {chosen && <button className="danger" onClick={() => { if (confirm('선택한 질문을 삭제할까요?')) {
            updateGame(latest => ({ ...latest, questions: { ...latest.questions, [chosen]: { id: chosen, removed: true } } }))
            setChosen(''); setDraft(newQuestion())
          } }}>질문 삭제</button>}</div>
      </div></section>
    </fieldset>
  </details>
}

