import { CharacterArt, characters } from './Characters'
import { useState } from 'react'
import { Camera, Upload } from 'lucide-react'
import { isRoomPhoto, prepareRoomPhoto, roomBackgroundIds, roomBackgrounds, roomCharacters, type RoomBackground, type RoomCharacter } from './room-profile'

export function RoomAvatar({ name, character, photo }: { name: string; character?: RoomCharacter; photo?: string }) {
  const [failedPhoto, setFailedPhoto] = useState<string>()
  const showPhoto = isRoomPhoto(photo) && photo !== failedPhoto
  return <span className="avatar" aria-hidden="true" data-character={showPhoto ? undefined : character}>
    {showPhoto ? <img src={photo} alt="" onError={() => setFailedPhoto(photo)}/> : character ? <CharacterArt character={character}/> : Array.from(name)[0]}
  </span>
}

export function RoomAppearance({ character, photo, background, onCharacter, onPhoto, onPhotoBusy, onBackground, disabled }: {
  character: RoomCharacter; background: RoomBackground; onCharacter: (value: RoomCharacter) => void
  photo?: string | null; onPhoto: (value: string | null) => void; onPhotoBusy: (busy: boolean) => void
  onBackground: (value: RoomBackground) => void; disabled: boolean
}) {
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  async function pick(file?: File) {
    if (!file || reading) return
    setReading(true); onPhotoBusy(true); setError('')
    try { onPhoto(await prepareRoomPhoto(file)) }
    catch (problem) { setError(problem instanceof Error ? problem.message : '사진을 읽지 못했어요.') }
    finally { setReading(false); onPhotoBusy(false) }
  }
  return <>
    <fieldset className="room-appearance" disabled={disabled || reading}>
      <legend>내 캐릭터</legend>
      <div className="room-character-options">
        {roomCharacters.map(id => <label className="room-appearance-option" key={id}>
          <input className="sr-only" type="radio" name="room-character" value={id} checked={!photo && character === id}
            onChange={() => { onCharacter(id); onPhoto(null) }}/>
          <span><CharacterArt character={id}/>{characters[id][0]}</span>
        </label>)}
      </div>
      <div className="button-row room-photo-actions">
        {photo && <RoomAvatar name="프로필" character={character} photo={photo}/>}
        {(['사진 찍기', '사진 업로드'] as const).map((label, index) => <label className="secondary" key={label}>
          {index === 0 ? <Camera size={16}/> : <Upload size={16}/>} {label}
          <input className="sr-only" type="file" accept="image/*" capture={index === 0 ? 'user' : undefined}
            onChange={event => { void pick(event.target.files?.[0]); event.target.value = '' }}/>
        </label>)}
        {photo && <button type="button" className="secondary" onClick={() => onPhoto(null)}>사진 빼기</button>}
      </div>
      <p className="muted">올린 사진은 이 방의 참여자에게 보여요.</p>
      {reading && <p role="status">사진을 준비하는 중이에요.</p>}
      {error && <p className="notice" role="alert">{error}</p>}
    </fieldset>
    <fieldset className="room-appearance" disabled={disabled}>
      <legend>내 화면 배경색</legend>
      <div className="room-background-options">
        {roomBackgroundIds.map(id => <label className="room-appearance-option" key={id}>
          <input className="sr-only" type="radio" name="room-background" value={id} checked={background === id}
            onChange={() => onBackground(id)}/>
          <span><i aria-hidden="true" style={{ background: roomBackgrounds[id].light }}/>{roomBackgrounds[id].name}</span>
        </label>)}
      </div>
    </fieldset>
  </>
}
