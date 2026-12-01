import { dances, restPose } from './stage-dance'
import type { Groove } from './stage-music'

export function StageDancer({ groove, beat, role = 'lead' }: {
  groove: Groove; beat: number; role?: 'lead' | 'left' | 'right'
}) {
  const { poses } = dances[groove]
  const backup = role !== 'lead'
  const mirror = role === 'left' ? -1 : 1
  const offset = backup && (groove === 'garage' || groove === 'disco') ? (role === 'left' ? 2 : 6) : 0
  const [x, y, tilt, facing, leftArm, rightArm, leftLeg, rightLeg] = beat < 0 ? restPose : poses[(beat + offset) % poses.length]
  const accessible = backup ? { 'aria-hidden': true as const } : { role: 'img', 'aria-label': '무대 의상을 입고 춤추는 린스텝' }
  return <svg viewBox="0 0 260 365" className={`idol-dancer idol-${role}`} {...accessible}>
    <ellipse cx="132" cy="347" rx="72" ry="10" fill="#1c1439" opacity=".40"/>
    <g className="idol-body" stroke="#412657" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"
      style={{ transform: `translate(${x * mirror}px, ${y}px) rotate(${tilt * mirror}deg) scaleX(${groove === 'pop' ? facing : facing * mirror})` }}>
      <g className="idol-leg left-leg" style={{ transform: `rotate(${leftLeg}deg)` }}>
        <path fill="#d395a6" d="m109 230 29 5-8 55-17 39-16 1 8-46z"/>
        <path fill="#ecebff" d="m98 311 22 1-6 24 4 9H81v-9l15-10z"/>
        <path fill="#ad8eed" d="M81 340h37v5H81z"/>
      </g>
      <g className="idol-leg right-leg" style={{ transform: `rotate(${rightLeg}deg)` }}>
        <path fill="#e7aabb" d="m134 234 25-7 9 52 2 47-16 4-13-48z"/>
        <path fill="#ecebff" d="m149 313 22-4 4 21 17 7v8h-38l-3-12z"/>
        <path fill="#ad8eed" d="M154 340h38v5h-38z"/>
      </g>
      <path fill="#4c295b" d="M102 107q-28 13-25 53 2 28-15 45 49 0 69-27 29 26 62 12-15-18-13-53 1-34-23-41z"/>
      <g className="idol-arm left-arm" style={{ transform: `rotate(${leftArm}deg)` }}>
        <path fill="#e7aabb" d="M107 151 90 141 69 116 62 87l-12-1 2 39q23 33 44 49z"/>
        <path fill="#d7cafa" d="m82 128 23 20-12 20-22-24z"/>
        <path fill="#e7aabb" d="M50 92q-9-9-12-17l4-1 6 5-4-13 5-1 7 13 2-8 4 1 1 19z"/>
      </g>
      <g className="idol-arm right-arm" style={{ transform: `rotate(${rightArm}deg)` }}>
        <path fill="#e7aabb" d="m157 144 23 10 24-17 6-24 11 3-3 32-43 30-18-10z"/>
        <path fill="#d7cafa" d="m162 143 27 7-10 25-22-6z"/>
        <path fill="#423156" d="m211 123 5-39 8 1-5 39z"/>
        <ellipse fill="#f8da85" cx="221" cy="83" rx="10" ry="8" transform="rotate(-20 221 83)"/>
        <path fill="#e7aabb" d="M210 116q-3-13 3-15l10 1 1 7-6 10z"/>
      </g>
      <path className="idol-top" fill="#baa6f3" d="m103 145 25-10 27 5 13 34-13 36-45 4-10-37z"/>
      <path fill="#f6e9fc" d="m116 140 5 14 14 13 14-21-3-8-17-3z"/>
      <path fill="#e7aabb" d="M121 119h25v26q-9 14-24 2z"/>
      <path className="idol-skirt" fill="#7452bc" d="m110 198 46-2 18 44q-20 8-39 4-17 4-41-3z"/>
      <path fill="none" stroke="#ead8ff" d="m119 205-9 31m25-29 1 32m12-34 13 31"/>
      <path fill="#f8dc9d" d="M109 196h48v9h-48z"/>
      <path fill="#f5b9bf" d="M96 89q2-32 36-36 37 0 40 38l-6 23q-12 24-35 22-26-2-34-29z"/>
      <path fill="#4c295b" d="M91 99q-4-16 4-36 13-25 40-21 31 3 37 34l-5 24q-6-19-17-25-15 18-39 15-8 12-15 17z"/>
      <path fill="none" stroke="#a975a3" d="M104 69q17-21 37-17m-25 23q22-4 33-19"/>
      <path fill="#f8dc9d" d="m167 60 3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1z"/>
      <path fill="none" d="M109 101q6-7 10-1m23-1q5-7 11-2"/>
      <path fill="#a9476e" d="M124 114q8 3 15-1-6 11-15 1z"/>
      <g fill="#e486a1" stroke="none"><ellipse cx="107" cy="111" rx="5" ry="2"/><ellipse cx="153" cy="107" rx="5" ry="2"/></g>
      <circle fill="#f8dc9d" cx="161" cy="116" r="3.9"/>
      <path fill="#fff4a8" d="m130 174 2 5 5 1-4 3 1 5-4-2-5 2 1-5-4-3 5-1z"/>
    </g>
  </svg>
}
