import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

// Local renderer. Install sherpa-onnx-node in the runtime directory and unpack the
// Supertonic 3 INT8 model separately. The website only needs the generated WAVs.
const [runtime, model, output = '../voice-render'] = process.argv.slice(2)
if (!runtime || !model) throw Error('Usage: node scripts/render-chanbit-voice.mjs <runtime> <model> [voice-render-directory]')
const require = createRequire(resolve(runtime, 'package.json'))
const { OfflineTts, GenerationConfig, writeWave } = require('sherpa-onnx-node')
const tts = new OfflineTts({
  model: {
    supertonic: {
      durationPredictor: join(model, 'duration_predictor.int8.onnx'),
      textEncoder: join(model, 'text_encoder.int8.onnx'),
      vectorEstimator: join(model, 'vector_estimator.int8.onnx'),
      vocoder: join(model, 'vocoder.int8.onnx'),
      ttsJson: join(model, 'tts.json'),
      unicodeIndexer: join(model, 'unicode_indexer.bin'),
      voiceStyle: join(model, 'voice.bin'),
    },
    numThreads: 2,
    provider: 'cpu',
  },
})

const generationConfig = new GenerationConfig({ sid: 5, numSteps: 8, speed: 1.20, extra: { lang: 'ko' } })
const clips = JSON.parse(readFileSync(join(output, 'manifest.json'), 'utf8')).filter(clip => clip.voice === 'chanbit')
if (!clips.length) throw Error('The manifest contains no Chanbit lines.')
for (const { id, text } of clips) {
  const { samples, sampleRate } = tts.generate({ text: text + '.', generationConfig })
  if (!samples.length || !writeWave(join(output, id + '.wav'), { samples, sampleRate })) throw Error('Could not render ' + id)
}
console.log(`Rendered ${clips.length} Korean rap lines with Supertonic M1.`)
