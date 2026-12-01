import fs from 'node:fs'
import {performances} from '../src/stage-music.ts'
import {jokes} from '../src/amen-data.ts'

const temp = '../voice-render'
const audio = 'public/voices'
const outputRate = 16000
fs.mkdirSync(temp, {recursive: true})
const rapOnly = process.argv.includes('--rap-only')
const groups = [
  ...performances.filter(({act}) => act !== 'dancer').map(({voiceId, act, song}) => ({
    id: voiceId, rate: 1, voice: act === 'yechan' ? 'chanbit' : 'heami',
    lines: act === 'yechan' ? song.rap : [`DJ 온비트! ${song.title}!`, ...song.chorus.slice(1), ...song.chorus],
  })),
  ...jokes.map(({id, question, answer}) => ({id, rate: 0, voice: 'heami', lines: [question, answer]})),
].filter(group => !rapOnly || group.voice === 'chanbit')

if (process.argv[2] === 'manifest') {
  const clips = groups.flatMap(({id, rate, voice, lines}) => lines.map((text, i) => ({id: id+'-'+i, rate, voice, text})))
  fs.writeFileSync(temp+'/manifest.json', JSON.stringify(clips), 'utf8')
  console.log(clips.length + ' clips')
} else {
  fs.mkdirSync(audio, {recursive:true})
  const timing = rapOnly ? JSON.parse(fs.readFileSync('src/voice-cues.json', 'utf8')).tracks : {}
  if (rapOnly) {
    for (const id of Object.keys(timing)) {
      if (id.startsWith('rap-full-')) delete timing[id]
    }
  }
  for (const group of groups) {
    const segments = group.lines.map((_, i) => extractVoice(fs.readFileSync(`${temp}/${group.id}-${i}.wav`)))
    let cursor = 0
    timing[group.id] = segments.map(segment => {
      const start = cursor
      cursor += segment.length
      return [start, segment.length]
    })
    fs.writeFileSync(`${audio}/${group.id}.wav`, wav(Buffer.concat(segments)))
  }
  fs.writeFileSync('src/voice-cues.json', JSON.stringify({ rate: outputRate, tracks: timing })+'\n')
  console.log(groups.length + ' Korean voice packs')
}

function extractVoice(file) {
  let pcm, rate
  for (let i = 12; i + 8 <= file.length;) {
    const name = file.toString('ascii', i, i + 4)
    const size = file.readUInt32LE(i + 4)
    if (name === 'fmt ') {
      if (file.readUInt16LE(i+8) !== 1 || file.readUInt16LE(i+10) !== 1 || file.readUInt16LE(i+22) !== 16) {
        throw Error('Expected mono PCM16 speech')
      }
      rate = file.readUInt32LE(i+12)
    }
    if (name === 'data') pcm = file.subarray(i + 8, i + 8 + size)
    i += 8 + size + (size % 2)
  }
  if (!rate || !pcm) throw Error('Missing speech data')
  let first = -1, last = 0
  for (let i=0; i<pcm.length/2; i++) {
    if (Math.abs(pcm.readInt16LE(i*2)) < 210) continue
    if (first < 0) first = i
    last = i
  }
  if (first < 0) throw Error('Silent speech')
  first = Math.max(0,first-160)
  last = Math.min(pcm.length/2-1,last+240)
  const output = Buffer.alloc(Math.ceil((last-first)*outputRate/rate))
  for (let i=0; i<output.length; i++) {
    const position = first + i*rate/outputRate
    const a = Math.floor(position), b = Math.min(a+1,last), weight = position-a
    output[i] = Math.max(0, Math.min(255,128+Math.round((pcm.readInt16LE(a*2)*(1-weight)+pcm.readInt16LE(b*2)*weight)/256)))
  }
  return output
}

function wav(samples) {
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(36+samples.length+(samples.length%2),4)
  header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16)
  header.writeUInt16LE(1,20)
  header.writeUInt16LE(1,22)
  header.writeUInt32LE(outputRate,24)
  header.writeUInt32LE(outputRate,28)
  header.writeUInt16LE(1,32)
  header.writeUInt16LE(8,34)
  header.write('data',36)
  header.writeUInt32LE(samples.length,40)
  return Buffer.concat([header,samples,Buffer.alloc(samples.length%2,128)])
}
