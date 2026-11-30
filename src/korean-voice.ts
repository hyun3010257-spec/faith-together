import cueFile from './voice-cues.json'

const tracks: Record<string, number[][]> = cueFile.tracks
const cache = new Map<string, Promise<ArrayBuffer>>()

export function fetchKoreanVoice(id: string) {
  const cached = cache.get(id)
  if (cached) return cached
  if (!tracks[id]) return Promise.reject(new Error('Missing voice track'))
  const request = fetch(`${import.meta.env.BASE_URL}voices/${id}.wav`).then(response => {
    if (!response.ok) throw new Error('Unable to load voice track')
    return response.arrayBuffer()
  })
  cache.set(id, request)
  request.catch(() => cache.delete(id))
  return request
}

export const voiceDuration = (id: string, part: number) => (tracks[id]?.[part]?.[1] ?? 0) / cueFile.rate

export function startVoice(context: AudioContext, buffer: AudioBuffer, id: string, part: number, time: number, length?: number) {
  const [offset, samples] = tracks[id][part]
  const seconds = samples / cueFile.rate
  const rate = length ? Math.max(1, seconds / length) : 1
  const source = context.createBufferSource()
  const volume = context.createGain()
  volume.gain.value = .88
  source.buffer = buffer
  source.playbackRate.value = rate
  source.connect(volume).connect(context.destination)
  source.start(time, offset / cueFile.rate, seconds)
  return source
}

export function playJokeBeat(context: AudioContext) {
  const output = context.createGain()
  output.gain.value = .16
  output.connect(context.destination)
  const start = context.currentTime
  for (let tick = 0; tick < 32; tick++) {
    const time = start + tick * .255
    const kick = tick % 4 === 0
    const note = context.createOscillator()
    const gain = context.createGain()
    note.type = kick ? 'sine' : 'triangle'
    note.frequency.setValueAtTime(kick ? 122 : tick % 2 ? 370 : 265, time)
    note.frequency.exponentialRampToValueAtTime(kick ? 58 : 140, time + .085)
    gain.gain.setValueAtTime(kick ? .43 : .12, time)
    gain.gain.exponentialRampToValueAtTime(.001, time + .125)
    note.connect(gain).connect(output)
    note.start(time)
    note.stop(time + .13)
  }
  return () => output.disconnect()
}
