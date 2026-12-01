import { useState } from 'react'

const suggestions = [
  '한 사람을 떠올리고, 이번 주에 각자 그 사람을 위해 기도하기',
  '각자 오랜만에 생각난 친구 한 명에게 안부 묻기',
  '다음 셀 모임에 초대하고 싶은 사람을 위해 함께 기도하기',
  '셀 단톡방에 이번 주 감사한 일 한 가지씩 나누기',
]

export function WeeklyPractice({ saved, onSave, disabled }: {
  saved?: string; onSave?: (practice: string) => void; disabled?: boolean
}) {
  const [draft, setDraft] = useState(saved ?? '')
  return <section className="weekly-practice" aria-labelledby="weekly-practice-heading">
    <h3 id="weekly-practice-heading">이번 주 셀 단체 실천</h3>
    {saved ? <p className="weekly-practice-chosen" role="status"><strong>우리가 정한 실천</strong><span>{saved}</span></p> :
      <p>이번 주에 우리 셀이 함께 해 볼 일 하나를 정해요.</p>}
    {onSave && <form onSubmit={event => {
      event.preventDefault()
      if (!disabled && draft.trim() && draft.trim() !== saved) onSave(draft.trim())
    }}>
      <div className="button-row weekly-practice-options">
        {suggestions.map(suggestion => <button type="button" key={suggestion} className="secondary" disabled={disabled}
          aria-pressed={draft === suggestion} onClick={() => setDraft(suggestion)}>{suggestion}</button>)}
      </div>
      <label className="form">함께 할 실천
        <input value={draft} maxLength={120} onChange={event => setDraft(event.target.value)}
          disabled={disabled} placeholder="예: 목요일 저녁에 각자 한 사람을 위해 기도하기"/>
      </label>
      <button type="submit" className="primary" disabled={disabled || !draft.trim() || draft.trim() === saved}>
        {saved ? '실천 수정 저장' : '함께 할 실천 정하기'}
      </button>
    </form>}
  </section>
}
