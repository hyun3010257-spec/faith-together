import { chanbitTrack } from './chanbit-track'

const counts = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a']

export function ChanbitScore() {
  return <section className="rap-score" aria-labelledby="chanbit-score-heading">
    <h3 id="chanbit-score-heading">리듬 악보</h3>
    <p>{chanbitTrack.meter}박자 · ♩ = {chanbitTrack.bpm} BPM</p>
    <ol className="rap-score-chords" aria-label="1~8마디 코드">
      {chanbitTrack.chords.map((chord, index) => <li key={index} aria-label={`${index + 1}마디 ${chord}`}>
        <small>{index + 1}마디</small><strong>{chord}</strong>
      </li>)}
    </ol>
    <div className="rap-score-scroll" role="region" aria-label="드럼 악보" tabIndex={0}>
      <table>
        <caption>기본 드럼 리듬 · 한 마디를 16칸으로 나눠요</caption>
        <thead><tr><th scope="col">악기</th>{counts.map((count, index) =>
          <th scope="col" className={index % 4 === 0 ? 'beat-start' : undefined} key={index}>{count}</th>)}</tr></thead>
        <tbody>{chanbitTrack.drumParts.map(part => <tr key={part.name}><th scope="row">{part.name}</th>
          {counts.map((_, index) => <td key={index} className={index % 4 === 0 ? 'beat-start' : undefined}>
            {part.steps.some(step => step === index) ? <><span aria-hidden="true">●</span><span className="sr-only">연주</span></> : <span aria-hidden="true">·</span>}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <p className="muted">반주 첫 박에 랩이 들어오고 가사 한 단락이 두 마디씩 이어져요. 4마디와 8마디 마지막 박에는 짧은 스네어 필인이 들어가요.</p>
  </section>
}
