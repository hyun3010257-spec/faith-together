import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BarChart3, Waves } from 'lucide-react'
import { findBalanceQuestion, type BalanceChoice, type BalanceRound } from './balance-game'
import { node, set, watch } from './firebase'
import type { Member } from './game'
import './balance-game.css'

function RoundVotes({ code, uid, round, members, online }: {
  code: string; uid: string; round: BalanceRound; members: Record<string, Member>; online: boolean
}) {
  const [votes, setVotes] = useState<Record<string, BalanceChoice>>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const path = `balanceVotes/${code}/${round.id}`
  const question = findBalanceQuestion(round.questionId)
  useEffect(() => watch<Record<string, BalanceChoice>>(path, value => setVotes(value || {}), () => setError(true)), [path])
  if (!question) return null

  async function cast(choice: BalanceChoice) {
    if (!round.open || !online || !votes || votes[uid] || pending) return
    setPending(true)
    setError(false)
    try { await set(node(`${path}/${uid}`), choice) }
    catch { setError(true) }
    finally { setPending(false) }
  }

  const presentVotes = Object.entries(votes || {}).filter(([id]) => members[id])
  return <>
    <h3>{question.prompt}</h3>
    <p className="muted">이름과 선택은 같은 모임방에 표시돼요.</p>
    <div className="balance-options">
      {(['a', 'b'] as const).map(choice => {
        const names = presentVotes.filter(([, pick]) => pick === choice).map(([id]) => ({ id, name: members[id].name }))
        const selected = votes?.[uid] === choice
        return <article className={`balance-option choice-${choice}`} key={choice}>
          <button type="button" className="secondary" aria-pressed={selected}
            disabled={!votes || !online || !round.open || pending || !!votes[uid]} onClick={() => void cast(choice)}>
            <strong>{question[choice]}</strong>
          </button>
          <strong>{names.length}명</strong>
          <progress value={names.length} max={Math.max(1, presentVotes.length)} aria-label={`${question[choice]} 선택 비율`}/>
          {names.length ? <ul aria-label={`${question[choice]} 선택한 사람`}>{names.map(person => <li key={person.id}>{person.name}</li>)}</ul> :
            <p className="muted">아직 선택한 분이 없어요.</p>}
        </article>
      })}
    </div>
    <p role="status">{presentVotes.length}명 선택{votes?.[uid] ? ` · 내 선택은 ${question[votes[uid]]}` : ''}{round.open ? '' : ' · 투표 종료'}</p>
    {error && <p className="notice" role="alert">투표를 처리할 수 없어요. 질문과 연결 상태를 확인해 주세요.</p>}
  </>
}

export function BalanceDialog({ code, uid, round, members, online, host, hostDisabled, next, finish, close }: {
  code: string; uid: string; round?: BalanceRound; members: Record<string, Member>; online: boolean; host: boolean
  hostDisabled: boolean; next: () => void; finish: () => void; close: () => void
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
    {round ? <RoundVotes key={round.id} code={code} uid={uid} round={round} members={members} online={online}/> :
      <p>{host ? '첫 질문을 열어 모두의 선택을 확인해 보세요.' : '진행자가 첫 질문을 열면 여기에 바로 표시돼요.'}</p>}
    {host && <div className="button-row balance-controls">
      <button type="button" className="primary" disabled={hostDisabled} onClick={next}>
        <ArrowRight size={17} aria-hidden="true"/> {round ? '다음 밸런스 질문' : '첫 밸런스 질문 열기'}
      </button>
      {round?.open && <button type="button" className="secondary" disabled={hostDisabled} onClick={finish}>
        <BarChart3 size={17} aria-hidden="true"/> 투표 마감
      </button>}
    </div>}
  </dialog>
}
