import { useRef, useState } from 'react'
import { Pencil } from 'lucide-react'
import { validName } from './game'

export function RoomNickname({ name, connected, save, roomName = false }: {
  name: string; connected: boolean; save: (name: string) => Promise<void>; roomName?: boolean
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
      setError(roomName ? '방 이름을 저장하지 못했어요. 연결 상태를 확인해 주세요.' : '닉네임을 저장하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.')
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
    }} disabled={busy}><Pencil size={15}/> {roomName ? '방 이름 바꾸기' : '내 닉네임 바꾸기'}</button>
    {draft !== undefined && <form className="room-nickname-form" onSubmit={event => { event.preventDefault(); void submit() }}>
      <label className="form">{roomName ? '새 방 이름' : '새 닉네임'}
        <input value={draft} autoComplete={roomName ? 'off' : 'nickname'} maxLength={20} required disabled={busy}
          onChange={event => setDraft(event.target.value)}/>
      </label>
      <button type="submit" className="primary" disabled={!connected || busy || nextName === name || !validName(nextName)}>
        {busy ? '저장 중…' : roomName ? '방 이름 저장' : '닉네임 저장'}
      </button>
      {error && <p className="notice" role="alert">{error}</p>}
    </form>}
    {saved && <small role="status">{roomName ? '방 이름을 바꿨어요.' : '닉네임을 바꿨어요.'}</small>}
  </div>
}
