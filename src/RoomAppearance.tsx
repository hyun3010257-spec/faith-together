import { CharacterArt, characters } from './Characters'
import { roomBackgroundIds, roomBackgrounds, roomCharacters, type RoomBackground, type RoomCharacter } from './room-profile'

export function RoomAvatar({ name, character }: { name: string; character?: RoomCharacter }) {
  return <span className="avatar" aria-hidden="true" data-character={character}>
    {character ? <CharacterArt character={character}/> : Array.from(name)[0]}
  </span>
}

export function RoomAppearance({ character, background, onCharacter, onBackground, disabled }: {
  character: RoomCharacter; background: RoomBackground; onCharacter: (value: RoomCharacter) => void
  onBackground: (value: RoomBackground) => void; disabled: boolean
}) {
  return <>
    <fieldset className="room-appearance" disabled={disabled}>
      <legend>내 캐릭터</legend>
      <div className="room-character-options">
        {roomCharacters.map(id => <label className="room-appearance-option" key={id}>
          <input className="sr-only" type="radio" name="room-character" value={id} checked={character === id}
            onChange={() => onCharacter(id)}/>
          <span><CharacterArt character={id}/>{characters[id][0]}</span>
        </label>)}
      </div>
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
