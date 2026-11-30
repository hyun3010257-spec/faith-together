import type { Groove, Performance } from './stage-music'

const kickPatterns: Record<Groove, number[]> = {
  house: [0, 4, 8, 12], funk: [0, 3, 8, 11, 14], pop: [0, 6, 8, 12, 14], garage: [0, 6, 10, 14],
  disco: [0, 4, 8, 12, 15], bounce: [0, 6, 8, 13], breaks: [0, 3, 7, 10, 14], anthem: [0, 4, 7, 8, 12, 14],
}
const vowels = [
  [750, 1250], [535, 1840], [665, 1350], [510, 1960], [545, 1090], [460, 1950], [540, 1080],
  [440, 2100], [430, 880], [620, 1150], [490, 1900], [430, 1760], [445, 880], [335, 840],
  [540, 1200], [470, 1950], [380, 2000], [335, 840], [375, 1500], [385, 1910], [285, 2250],
] as const

export const barDuration = (bpm: number) => 240 / bpm
export const performanceBars = 8
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

// A vowel/formant voice tuned to each Hangul syllable supplies the sung melody.
function vocal(context: AudioContext, text: string, pitch: number, length: number) {
  const hangul = Math.max(0, text.charCodeAt(0) - 0xac00)
  const vowel = vowels[Math.floor(hangul / 28) % 21]
  const initial = Math.floor(hangul / 588)
  const final = hangul % 28
  const rate = 12000
  const voice = context.createBuffer(1, Math.ceil(length * rate), rate)
  const samples = voice.getChannelData(0)
  const frequency = hz(pitch)
  const harmonics = Array.from({ length: 15 }, (_, i) => {
    const harmonic = i + 1
    const f = frequency * harmonic
    const [low, high] = vowel
    return (0.28 + 1.25 * Math.exp(-(((f - low) / 270) ** 2))
      + 0.67 * Math.exp(-(((f - high) / 430) ** 2))) / harmonic
  })
  const consonant = initial === 11 ? .014 : .052
  let phase = 0
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate
    const envelope = Math.min(1, time / .018, (length - time) / .045)
    phase += 2 * Math.PI * frequency * (1 + .011 * Math.sin(time * 34)) / rate
    let sum = 0
    for (let h = 0; h < harmonics.length; h++) sum += harmonics[h] * Math.sin(phase * (h + 1))
    const attack = time < consonant ? .33 : 1
    const air = time < consonant || (final !== 0 && time > length - .04) ? (Math.random() - .5) * .34 : 0
    samples[i] = (sum * .48 * attack + air) * envelope
  }
  return voice
}

export function playStageMusic(context: AudioContext, performance: Performance, delay = 0) {
  const { song, act, bpm } = performance
  const beat = 60 / bpm
  const start = context.currentTime + delay
  const mix = context.createGain()
  const compressor = context.createDynamicsCompressor()
  mix.gain.value = .7
  compressor.threshold.value = -16
  mix.connect(compressor).connect(context.destination)
  const noise = context.createBuffer(1, Math.floor(context.sampleRate * .23), context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  let ended = false
  const active = new Set<AudioScheduledSourceNode>()
  function schedule(source: AudioScheduledSourceNode, time: number, length: number) {
    active.add(source)
    source.onended = () => active.delete(source)
    source.start(time)
    source.stop(time + length)
  }
  function shaped(source: AudioNode, time: number, length: number, volume: number, attack = .008) {
    const amp = context.createGain()
    amp.gain.setValueAtTime(.0001, time)
    amp.gain.exponentialRampToValueAtTime(volume, time + attack)
    amp.gain.exponentialRampToValueAtTime(.0001, time + length)
    source.connect(amp).connect(mix)
  }
  function tone(type: OscillatorType, note: number, time: number, length: number, volume: number, slide?: number) {
    const oscillator = context.createOscillator()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(hz(note), time)
    if (slide !== undefined) oscillator.frequency.exponentialRampToValueAtTime(hz(slide), time + length * .65)
    shaped(oscillator, time, length, volume)
    schedule(oscillator, time, length)
  }
  function percussion(filter: BiquadFilterType, cutoff: number, time: number, length: number, volume: number) {
    const source = context.createBufferSource()
    const band = context.createBiquadFilter()
    source.buffer = noise
    band.type = filter
    band.frequency.value = cutoff
    band.Q.value = .7
    source.connect(band)
    shaped(band, time, length, volume, .003)
    schedule(source, time, length)
  }
  function singing(letter: string, note: number, time: number, length: number, volume: number) {
    const source = context.createBufferSource()
    source.buffer = vocal(context, letter, note, length)
    shaped(source, time, length, volume, .015)
    schedule(source, time, length)
  }
  for (let bar = 0; bar < performanceBars; bar++) {
    const at = start + bar * beat * 4
    const accent = bar >= 4
    const chord = song.chords[bar % song.chords.length]
    const root = song.root + chord - 12
    const third = chord === 2 || chord === 9 ? 3 : 4
    const chordNotes = [root, root + third, root + 7]
    const kicks = kickPatterns[song.groove]
    const dance = act === 'dancer'
    const mixDrop = act === 'dj' && accent
    for (const offset of mixDrop ? [...new Set([0, 4, 8, 12, ...kicks])] : kicks) {
      tone('sine', 47, at + offset * beat / 4, .18, mixDrop ? .42 : .33, 29)
    }
    for (const offset of [1, 3]) {
      percussion('bandpass', 1780, at + offset * beat, .16, mixDrop ? .18 : .13)
      tone('triangle', 46, at + offset * beat, .10, .07)
    }
    for (let i = 0; i < 8; i++) {
      const swing = song.groove === 'garage' && i % 2 ? .07 : 0
      percussion('highpass', 6500, at + (i * .5 + swing) * beat, i % 2 ? .105 : .045, i % 2 ? .08 : .035)
    }
    if (bar === 3 || bar === 7) {
      for (let i = 0; i < 4; i++) percussion('bandpass', 2400, at + (3 + i / 4) * beat, .09, .05 + i * .027)
    }
    for (const [i, step] of (act === 'yechan' ? [0, 1.5, 2.5, 3.5] : [.5, 1.5, 2.5, 3.5]).entries()) {
      tone(mixDrop ? 'triangle' : 'sine', root - 12 + (i === 2 ? 7 : i === 3 && song.groove === 'funk' ? 12 : 0), at + beat * step, beat * .56, .24)
    }
    for (const note of chordNotes) {
      tone('triangle', note + 12, at, beat * 3.85, dance ? .047 : .035)
      if (mixDrop || dance) tone('triangle', note + 24, at + beat * 2.5, beat * .8, .037)
    }
    for (let i = 0; i < 8; i++) {
      if (act === 'yechan' && !accent && i % 2) continue
      tone(i % 2 ? 'sine' : 'triangle', chordNotes[i % 3] + (i % 3 === 0 ? 24 : 12), at + i * beat / 2, beat * .32, .042)
    }
    const letters = [...song.chorus[bar % 4].replace(/\s/g, '')]
    const hasChorus = dance || accent || (act === 'dj' && bar % 2 === 0)
    if (!hasChorus) continue
    const duration = 4 * beat / letters.length
    for (const [i, letter] of letters.entries()) {
      const note = song.root + song.melody[(i + bar) % song.melody.length]
      const time = at + i * duration
      tone(act === 'dj' ? 'triangle' : 'sine', note + (mixDrop ? 12 : 0), time, duration * .92, mixDrop ? .095 : .068)
      if (act !== 'dj' || i % (mixDrop ? 2 : 3) === 0) singing(letter, note, time, duration * .88, dance ? .19 : .13)
      if (dance && accent && i % 2 === 0) singing(letter, note - 12, time, duration * .76, .052)
    }
  }
  return () => {
    if (ended) return
    ended = true
    mix.disconnect()
    compressor.disconnect()
    active.forEach(source => source.stop())
  }
}
