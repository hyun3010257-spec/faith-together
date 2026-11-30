import { spawn } from 'node:child_process'
import { createServer } from 'vite'

process.env.VITE_USE_EMULATORS = 'true'
const server = await createServer({ server: { host: '127.0.0.1', port: 5173, strictPort: true } })
try {
  await server.listen()
  for (const args of [['--test', 'tests/rules.test.mjs'], ['tests/browser.mjs']]) {
    const status = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, { stdio: 'inherit' })
      child.once('error', reject)
      child.once('exit', (code, signal) => resolve(code ?? (signal ? 1 : 0)))
    })
    if (status) {
      process.exitCode = status
      break
    }
  }
} finally {
  await server.close()
}
