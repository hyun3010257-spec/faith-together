import type { Mood, Pose } from './AmenArt'
import { AmenArt } from './AmenArt'

export const characters = {
  amen: ['아멘이', 'AMEN'], thanks: ['햇살이', 'SUNSHINE'], grow: ['새싹이', 'GROW'],
  gospel: ['복음이', 'GOSPEL'], shalom: ['샬롬이', 'SHALOM'], word: ['말씀이', 'WORD'],
  yechan: ['MC 찬빛', 'MC CHANBIT'], dancer: ['린스텝', 'RIN STEP'], dj: ['DJ 온비트', 'DJ ONBEAT'],
} as const
export type Character = keyof typeof characters
export const characterIds = Object.keys(characters) as Character[]
export type CharacterPose = Pose | 'tilt' | 'hide' | 'speech'
const shapes = {
  thanks: { body: '#ffe8a8', shade: '#f4ba54', ink: '#8c6840' },
  grow: { body: '#ddedb8', shade: '#88b96e', ink: '#507143' },
  gospel: { body: '#cae9f7', shade: '#94c8eb', ink: '#4e7393' },
  shalom: { body: '#eae0f9', shade: '#c6aee2', ink: '#796696' },
  word: { body: '#f8e2c2', shade: '#dbab74', ink: '#865c39' },
  yechan: { body: '#dcd2f6', shade: '#9d89cd', ink: '#4d3b73' },
  dancer: { body: '#f6d4e6', shade: '#ca83ad', ink: '#704260' },
  dj: { body: '#caede5', shade: '#6db1a5', ink: '#315d58' },
}
export function CharacterArt({ character, mood = 'calm', pose = 'still', className = '' }:
  { character: Character; mood?: Mood; pose?: CharacterPose; className?: string }) {
  if (character === 'amen') return <AmenArt mood={mood} pose={pose === 'tilt' || pose === 'hide' || pose === 'speech' ? 'still' : pose}
    className={`character-art character-amen pose-${pose} ${className}`} />
  const { body, shade, ink } = shapes[character]
  return <svg viewBox="0 0 140 116" className={`amen-art character-art character-${character} pose-${pose} ${className}`} aria-hidden="true">
    <ellipse cx="70" cy="106" rx="38" ry="5" fill={shade} opacity=".25"/>
    <g fill={body} stroke={ink} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      {character === 'thanks' && <>
        <path d="M70 75v26m0-10q-15-1-18-12 11-2 18 9m0 1q11-13 23-8-4 11-23 12" fill="#b2cd80"/>
        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx="70" cy="26" rx="10" ry="18" fill={shade} transform={`rotate(${i * 40} 70 55)`} />)}
        <circle cx="70" cy="55" r="29" />
      </>}
      {character === 'grow' && <>
        <path d="M71 65q5-28-11-43m12 27q11-18 26-18" fill="none"/>
        <path d="M65 38Q42 44 38 15q24-2 29 18m8 15q2-27 30-26-1 25-30 26z" fill={shade}/>
        <path d="M40 74q1-25 30-26 29 0 30 25 0 28-30 28T40 74z"/>
      </>}
      {character === 'gospel' && <>
        <path d="M41 55q-13-13-25-11l7 18-7 17q13 0 25-12m23-20q7-17 20-17l8 16" fill={shade}/>
        <path d="M36 62q11-28 46-28 25 1 36 25-11 31-41 30Q50 88 36 62z"/>
        <path d="M61 73q0 10 9 14 9-6 4-13" fill={shade}/>
      </>}
      {character === 'shalom' && <>
        <path d="M35 79q-13-3-12-16 1-14 16-15 2-14 13-17 12-4 20 5 11-13 25-4 9 5 9 17 13 2 13 15 0 13-13 16-14 13-31 8-9 7-24 1-12-2-16-10z"/>
        <path d="M40 80q13 10 27 6m25-2q10 0 15-7" fill="none" opacity=".5"/>
      </>}
      {character === 'word' && <>
        <path d="M37 70q-1-15 3-25 7-24 31-25 23 1 28 24 7 14 5 25l-3 25q-5 10-31 9-26 1-31-9z" fill={shade}/>
        <path d="M44 69q-5-39 26-41 29 2 26 41l-3 21q-11 8-23 7-17 0-24-7z"/>
        <path d="M57 41l7-5m11 4 6-4" fill="none" />
      </>}
      {character === 'yechan' && <>
        <path d="M41 75l-10 14q12 1 19-4m48-9 10 13q-12 1-19-4" fill={shade}/>
        <path d="M53 94l-7 9h15m23-9 7 9H76" fill="none"/>
        <path d="M39 67c0-24 13-34 30-34s32 10 32 34c0 23-12 31-31 31S39 90 39 67z"/>
        <path d="M46 83q24 14 48 0l-5 11q-19 9-38 0z" fill="#bde5cf"/>
        <path d="M44 42q-2-21 20-24 25-5 35 19L70 48z" fill={shade}/>
        <path d="M64 43q23-10 42-7 5 2 3 5-11 9-39 8z" fill="#bde5cf"/>
        <path d="M96 88l10-21" fill="none" strokeWidth="5"/>
        <ellipse cx="108" cy="64" rx="7" ry="6" fill="#f6d89b" transform="rotate(-18 108 64)"/>
        <path d="M114 34v-13l10-3v11m-10 5q-6-2-6 2 0 4 6-2m10-5q-6-2-6 2 0 4 6-2" fill="none"/>
      </>}
      {character === 'dancer' && <>
        <path className="dance-foot dance-left" d="M58 86l-8 14-10 2 1 6 18-1 8-15" fill="#fff1b4"/>
        <path className="dance-foot dance-right" d="M82 86l8 14 10 2-1 6-18-1-8-15" fill="#fff1b4"/>
        <path d="M46 71q-12-4-17-17m65 17q12-4 17-17" fill="none" strokeWidth="6"/>
        <path d="M39 64q0-30 31-30t31 30q0 28-31 28T39 64z"/>
        <path d="M43 45q13-23 54-3l-2 9q-28-12-50 3z" fill="#fff1b4"/>
        <path d="M103 28l3 7 7 1-6 4 2 7-6-4-6 4 2-7-6-4 7-1z" fill="#fff1b4" strokeWidth="1.2"/>
        <path d="M33 80l-8 5m83-6 8 5" fill="none"/>
      </>}
      {character === 'dj' && <>
        <path d="M40 64q0-33 30-33t30 33q0 25-30 25T40 64z"/>
        <path d="M36 59V50a34 34 0 0 1 68 0v9" fill="none" strokeWidth="6"/>
        <rect x="29" y="48" width="15" height="24" rx="6" fill="#e1d0fa"/>
        <rect x="96" y="48" width="15" height="24" rx="6" fill="#e1d0fa"/>
        <rect x="30" y="80" width="80" height="23" rx="7" fill={shade}/>
        <g className="stage-record">
          <ellipse cx="51" cy="91" rx="12" ry="7" fill="#e5daf3"/><path d="m46 89 5 2 4 2" fill="none"/>
        </g>
        <path d="M73 86v11m11-11v11m11-11v11m-25-7h6m5 3h6m5-4h6" fill="none" stroke="#244c46"/>
      </>}
      {pose === 'wave' && <g className="amen-hoof"><path d="M101 74q14-7 15-20 1-5 5-4 7 3 3 11-4 14-21 19" fill={shade}/></g>}
      {mood === 'sleepy' ? <path d="M55 59q4 4 8 0m15 0q4 4 8 0" fill="none"/> :
        mood === 'smile' || mood === 'touched' ? <path d="M55 60q4-6 8 0m15 0q4-6 8 0" fill="none"/> :
        <g fill={ink} stroke="none"><circle cx="59" cy="58" r={mood === 'surprise' ? 3.7 : 2.5}/><circle cx="82" cy="58" r={mood === 'surprise' ? 3.7 : 2.5}/></g>}
      {mood === 'surprise' || mood === 'awkward' ? <ellipse cx="71" cy="69" rx="3.5" ry="4" fill="#e7a598"/> :
        <path d={mood === 'smile' ? 'M65 68q7 10 13 0z' : 'M67 68q4 4 8 0'} fill={mood === 'smile' ? '#e7a598' : 'none'}/>}
      <g fill="#edaaa5" stroke="none" opacity=".7"><ellipse cx="53" cy="67" rx="5" ry="2.5"/><ellipse cx="89" cy="67" rx="5" ry="2.5"/></g>
      {(mood === 'awkward' || mood === 'touched') && <path d="M93 59q7 7 2 10-5 0-2-10z" fill="#a6d9ed" strokeWidth="1"/>}
      {pose === 'read' && <path d="M53 81q10-7 17 1 10-8 18-1v15q-11-5-18 0-8-5-17 0z" fill="#bfd3a0"/>}
    </g>
  </svg>
}
