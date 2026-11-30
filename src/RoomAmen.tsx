import { useEffect, useRef, useState } from 'react'
import { AmenMascot, MascotMessage, useMascotCue, type AmenEvent, type Cue } from './Amen'
import { CharacterArt, characterIds } from './Characters'
import { boardById } from './sharing-board'
import type { Card, Room } from './game'

export const cardSignals: Record<Card, Cue> = {
  grateful: { cast: ['thanks'], line: '오늘의 고마운 순간을 나눠 봐요~' }, word: { cast: ['word'], line: '영의 양식 드실게요~' },
  blessing: { cast: ['thanks'], line: '오늘도 축복합니다!' }, prayer: { cast: ['shalom'], line: '잠깐! 기도했나요?', pose: 'still' },
  open: { cast: ['amen'], line: '무슨 이야기 할 거예양?' }, practice: { cast: ['grow'], line: '이제 삶에서 실천할 시간!' },
  partner: { cast: ['gospel'], line: '함께 복음을 전해요!' },
}
export function RoomAmen({ room, uid, miniActive }: { room: Room; uid: string; miniActive: boolean }) {
  const { game, mini } = room
  const signal = useMascotCue()
  const previous = useRef({ question: game.question, shared: game.shared, mini: mini?.id, miniActive })
  const [event, setEvent] = useState<AmenEvent>(game.status === 'lobby' ? 'welcome' : 'ready')
  useEffect(() => {
    const old = previous.current
    const question = game.question
    previous.current = { question, shared: game.shared, mini: mini?.id, miniActive }
    if (game.status === 'ended' || game.paused || game.event || !question) signal.clear()
    if (game.status !== 'playing' || game.paused || game.event) {
      if (game.status === 'lobby') setEvent('welcome')
      return
    }
    if (question && boardById.has(question.id)) { signal.clear(); return }
    if (question && (!old.question || old.question.card !== question.card) && game.current === uid) {
      const quiet = question.card === 'prayer' || question.level !== 'light'
      signal.send({ ...cardSignals[question.card], place: 'near-cards', ...(quiet && question.card !== 'grateful' ? { pose: 'still' } : {}) })
    } else if (question && old.question?.id !== question.id) setEvent(game.remaining === 0 ? 'exhausted' : 'changed')
    else if (mini && old.mini !== mini.id) setEvent('miniStart')
    else if ((mini && old.miniActive && !miniActive) || (!mini && old.mini)) setEvent('miniEnd')
    else if (game.shared > old.shared) setEvent('finished')
    else if (!question) setEvent('ready')
  }, [game.rev, game.status, mini?.id, miniActive, uid])
  if (game.status === 'ended') return <Goodbye />
  const token = mini ? `${mini.id}:${miniActive}:${game.rev}` : `${game.rev}:${Object.keys(room.members).length}`
  const serious = !!game.question && (boardById.has(game.question.id) || game.question.level !== 'light' || game.question.card === 'prayer')
  return <>
    {!game.paused && !game.event && <MascotMessage cue={signal.cue} dismiss={signal.clear} />}
    <AmenMascot event={event} token={token} silent={!!signal.cue || !!game.event || !!game.reflectionUntil || game.paused || serious} quiet={!!game.question} />
  </>
}
const lines = ['함께해서 감사했어요!', '우리를 하나로 잇는 분은 예수 그리스도입니다.', '오늘의 나눔이 삶 속에서 복음으로 이어지기를!']
function Goodbye() {
  const [line, setLine] = useState(0)
  useEffect(() => {
    const timers = [window.setTimeout(() => setLine(1), 3100), window.setTimeout(() => setLine(2), 6200)]
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [])
  return <section className="panel amen-goodbye">
    <div className="amen-cast">{characterIds.map(character => <CharacterArt key={character} character={character} pose="wave" mood="smile"/>)}</div>
    <p aria-live="polite"><strong>{lines[line]}</strong></p>
  </section>
}
