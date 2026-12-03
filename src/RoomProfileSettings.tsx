import { useEffect, useRef, useState } from 'react'
import { RoomAppearance } from './RoomAppearance'
import { roomBackgrounds, type RoomBackground, type RoomCharacter } from './room-profile'

export function RoomProfileSettings({ character, background, connected, save, close }: {
  character?: RoomCharacter; background: RoomBackground; connected: boolean
  save: (character: RoomCharacter, background: RoomBackground) => Promise<void>; close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [avatar, setAvatar] = useState(character ?? 'amen')
  const [color, setColor] = useState(background)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const submitting = useRef(false)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  async function submit() {
    if (submitting.current || (!connected && avatar !== character)) return
    submitting.current = true
    setBusy(true)
    setError(false)
    try { await save(avatar, color); close() }
    catch { setError(true) }
    finally { setBusy(false); submitting.current = false }
  }

  return <dialog ref={dialog} className="board-dialog room-profile-dialog" aria-labelledby="room-profile-title" onCancel={event => {
    event.preventDefault()
    if (!submitting.current) close()
  }}>
    <div className="board-dialog-top"><h2 id="room-profile-title">내 화면 설정</h2>
      <button type="button" className="secondary" disabled={busy} onClick={close}>닫기</button>
    </div>
    <form className="form" onSubmit={event => { event.preventDefault(); void submit() }}>
      <div className="room-background-preview" style={{ backgroundColor: roomBackgrounds[color].light }}>{roomBackgrounds[color].name} 배경 미리 보기</div>
      <RoomAppearance character={avatar} background={color} onCharacter={setAvatar} onBackground={setColor} disabled={busy}/>
      <p className="muted">캐릭터는 모임방에 함께 보여요. 배경색은 내 화면에 적용돼요.</p>
      <button type="submit" className="primary" disabled={busy || (!connected && avatar !== character)}>
        {busy ? '저장 중…' : '설정 적용'}
      </button>
      {error && <p className="notice" role="alert">설정을 저장하지 못했어요. 연결 상태를 확인해 주세요.</p>}
    </form>
  </dialog>
}
