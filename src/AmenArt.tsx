export type Mood = 'calm' | 'smile' | 'surprise' | 'awkward' | 'sleepy' | 'touched'
export type Pose = 'still' | 'wave' | 'peek' | 'jump' | 'run' | 'read'
export function AmenArt({ mood = 'calm', pose = 'still', className = '' }: { mood?: Mood; pose?: Pose; className?: string }) {
  const happy = mood === 'smile' || mood === 'touched'
  const surprise = mood === 'surprise' || mood === 'awkward'
  return <svg viewBox="0 0 140 116" className={`amen-art amen-${pose} ${className}`} aria-hidden="true">
    <ellipse cx="70" cy="107" rx="39" ry="5" fill="#a4b995" opacity=".3" />
    <g stroke="#746659" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M43 90q-4 10 2 13h8l2-13m30 0 2 13h8q6-3 2-12" fill="#baa993"/>
      <path d="M48 65q-17 2-17 15-1 11 12 9 3 11 16 7 9 9 20 2 12 7 20-1 16 2 15-13-1-16-22-19z" fill="#fffaf0"/>
      <path d="M40 38q-20-8-23 4-4 12 19 13l13-7m51-10q20-8 23 4 4 12-19 13l-13-7" fill="#f5dfd2"/>
      <path d="M37 36q-8-10 2-17 7-5 11 1-1-12 11-13 9 0 12 7 7-9 16-4 8 3 7 12 13-5 17 6 2 8-5 13 8 11-2 18 2 13-12 15-7 13-20 6-14 10-26-1-13 0-16-12-10-4-6-15-5-8 11-16z" fill="#fffdf5"/>
      <path d="M48 40q2-11 11-10 7 1 11 5 6-7 14-4 10 1 11 10 7 13-2 25-7 10-23 10-15 0-22-10-8-11 0-26z" fill="#f2dcca"/>
      <path d="M67 56q3-3 6 0l-3 3z" fill="#92715f" strokeWidth="1.4" />
      {happy ? <path d="M53 50q4-5 8 0m18 0q4-5 8 0" fill="none" strokeWidth="2"/> :
        mood === 'sleepy' ? <path d="M53 51q4 3 8 0m18 0q4 3 8 0" fill="none" strokeWidth="2"/> : <g fill="#51463d" stroke="none">
          <circle cx="57" cy="49" r={surprise ? 3.3 : 2.4}/><circle cx="83" cy="49" r={surprise ? 3.3 : 2.4}/>
        </g>}
      {surprise ? <ellipse cx="70" cy="63" rx={mood === 'awkward' ? 3 : 4.5} ry="3.2" fill="#eeb8aa"/> :
        <path d={happy ? 'M64 62q6 10 12 0z' : 'M66 62q4 4 8 0'} fill={happy ? '#efb9ad' : 'none'} strokeWidth="1.5"/>}
      <g fill="#ecb6ad" stroke="none" opacity=".8"><ellipse cx="51" cy="57" rx="5" ry="2.8"/><ellipse cx="89" cy="57" rx="5" ry="2.8"/></g>
      {mood === 'awkward' && <path d="M102 53q8 9 2 11-6 0-2-11z" fill="#b6dbe0" strokeWidth="1.3"/>}
      {mood === 'touched' && <path d="M89 64q10 8 2 10-6 0-2-10z" fill="#b6dbe0" strokeWidth="1.2"/>}
      {pose === 'wave' && <path className="amen-hoof" d="M99 83q10-5 13-19 1-5 7-3 4 1 1 8-6 18-16 21" fill="#e9dacc"/>}
      {pose === 'read' && <><path d="M52 77q9-4 18 4 9-8 18-4v20q-9-4-18 2-9-6-18-2z" fill="#b3cda9"/><path d="M70 81v18m-13-15 8 2m10 0 8-2" fill="none" strokeWidth="1.3"/></>}
    </g>
    {mood === 'sleepy' && <text x="107" y="27" fill="#6d7967" fontSize="19" fontWeight="700">Z</text>}
  </svg>
}
