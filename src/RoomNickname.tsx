import { useRef, useState } from 'react'
import { Pencil } from 'lucide-react'
import { validName } from './game'

export function RoomNickname({ name, connected, save }: {
  name: string; connected: boolean; save: (name: string) => Promise<void>
}) {
  const [draft, setDraft] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const submitting = useRef(false)
  const nextName = draft?.trim() ?? ''

  async function submit() {
    if (!connected || submitting.current || nextName === name || !validName(nextName)) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      await save(nextName)
      setDraft(undefined)
      setSaved(true)
    } catch {
      setError('닉네임을 저장하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.')
    } finally {
      setBusy(false)
      submitting.current = false
    }
  }

  return <div className="room-nickname">
    <button type="button" className="secondary" aria-expanded={draft !== undefined} onClick={() => {
      if (draft !== undefined) {
        setDraft(undefined)
        return
      }
      setError('')
      setSaved(false)
      setDraft(name)
    }} disabled={busy}><Pencil size={15}/> 내 닉네임 바꾸기</button>
    {draft !== undefined && <form className="room-nickname-form" onSubmit={event => { event.preventDefault(); void submit() }}>
      <label className="form">새 닉네임
        <input value={draft} autoComplete="nickname" maxLength={20} required disabled={busy}
          onChange={event => setDraft(event.target.value)}/>
      </label>
      <button type="submit" className="primary" disabled={!connected || busy || nextName === name || !validName(nextName)}>
        {busy ? '저장 중…' : '닉네임 저장'}
      </button>
      {error && <p className="notice" role="alert">{error}</p>}
    </form>}
    {saved && <small role="status">닉네임을 바꿨어요.</small>}
  </div>
}
