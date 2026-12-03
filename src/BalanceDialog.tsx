import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Waves } from 'lucide-react'
import { findBalanceQuestion, type BalanceChoice, type BalanceRound } from './balance-game'
import { node, set, watch } from './firebase'
import type { Member } from './game'
import './balance-game.css'

function RoundVotes({ code, uid, round, members, online, nextDisabled, next }: {
  code: string; uid: string; round: BalanceRound; members: Record<string, Member>; online: boolean
  nextDisabled: boolean; next: () => void
}) {
  const [votes, setVotes] = useState<Record<string, BalanceChoice>>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const path = `balanceVotes/${code}/${round.id}`
  const question = findBalanceQuestion(round.questionId)
  useEffect(() => watch<Record<string, BalanceChoice>>(path, value => setVotes(value || {}), () => setError(true)), [path])
  if (!question) return null

  async function cast(choice: BalanceChoice) {
    if (!eligible || !online || !votes || votes[uid] || pending) return
    setPending(true)
    setError(false)
    try { await set(node(`${path}/${uid}`), choice) }
    catch { setError(true) }
    finally { setPending(false) }
  }

  // Keep the same voting group across refreshes. Leaving the room removes that member from the group.
  const voters = Object.keys(round.voters || {}).filter(id => members[id] || votes?.[id])
  const presentVotes = voters.filter(id => votes?.[id])
  const revealed = !!votes && !pending && voters.length === presentVotes.length
  const eligible = !!round.voters?.[uid]
  return <>
    <h3>{question.prompt}</h3>
    <p className="muted">{eligible ? '두 칸 중 하나를 골라 주세요. 모두 고르면 결과와 닉네임이 공개돼요.' : '이번 질문이 시작된 뒤 입장했어요. 다음 질문부터 선택할 수 있어요.'}</p>
    <div className="balance-options">
      {(['a', 'b'] as const).map(choice => {
        const names = presentVotes.filter(id => votes?.[id] === choice).map(id => ({ id, name: members[id]?.name || '퇴장한 참여자' }))
        const selected = votes?.[uid] === choice
        const className = `balance-option choice-${choice}`
        return revealed ? <article className={className} key={choice}>
          <strong>{question[choice]} · {names.length}명</strong>
          <progress value={names.length} max={Math.max(1, presentVotes.length)} aria-label={`${question[choice]} 선택 비율`}/>
          {names.length ? <ul aria-label={`${question[choice]} 선택한 사람`}>{names.map(person => <li key={person.id}>{person.name}</li>)}</ul> :
            <p className="muted">이쪽을 고른 사람이 없어요.</p>}
        </article> : <button type="button" className={className} key={choice} aria-pressed={selected}
          disabled={!votes || !online || !eligible || pending || !!votes[uid]} onClick={() => void cast(choice)}>{question[choice]}</button>
      })}
    </div>
    <p role="status">{revealed ? '결과가 공개됐어요' : `${presentVotes.length} / ${voters.length}명 선택`}{votes?.[uid] ? ` · 내 선택은 ${question[votes[uid]]}` : ''}</p>
    {error && <p className="notice" role="alert">투표를 처리할 수 없어요. 질문과 연결 상태를 확인해 주세요.</p>}
    {revealed && <div className="button-row balance-controls">
      <button type="button" className="primary" disabled={!online || nextDisabled} onClick={next}>
        <ArrowRight size={17} aria-hidden="true"/> 다음 밸런스 질문
      </button>
    </div>}
  </>
}

export function BalanceDialog({ code, uid, round, members, online, nextDisabled, next, close, nominationNotice }: {
  code: string; uid: string; round: BalanceRound; members: Record<string, Member>; online: boolean
  nextDisabled: boolean; next: () => void; close: () => void; nominationNotice?: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog ref={dialog} className="board-dialog balance-dialog" aria-labelledby="balance-title" onCancel={event => {
    event.preventDefault()
    close()
  }}>
    <div className="board-dialog-top">
      <h2 id="balance-title"><Waves size={22} aria-hidden="true"/> 밸런스 게임</h2>
      <button type="button" className="secondary" onClick={close}>나눔판으로 돌아가기</button>
    </div>
    {nominationNotice}
    <RoundVotes key={round.id} code={code} uid={uid} round={round} members={members} online={online}
      nextDisabled={nextDisabled} next={next}/>
  </dialog>
}
