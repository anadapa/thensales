import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// Keep the testing browser and its cache inside this checkout on every platform.
const cli = join(
  dirname(createRequire(import.meta.url).resolve('playwright/package.json')),
  'cli.js',
)
const args = process.argv.slice(2)
let server
try {
  // Own the Vite lifecycle directly, avoiding orphan shell processes on Windows.
  if (args[0] === 'test') {
    const { createServer } = await import('vite')
    server = await createServer({ server: { host: '127.0.0.1', port: 4173, strictPort: true } })
    await server.listen()
  }
  const child = spawn(process.execPath, [cli, ...args], {
    stdio: 'inherit',
    env: {
      ...process.env,
      THEN_SALES_E2E_SERVER: server ? '1' : '0',
      PLAYWRIGHT_BROWSERS_PATH:
        process.env.PLAYWRIGHT_BROWSERS_PATH ??
        fileURLToPath(new URL('../.local/playwright', import.meta.url)),
    },
  })
  const stop = () => child.kill()
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  process.exitCode = await new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code) => resolve(code ?? 1))
  })
  process.removeListener('SIGINT', stop)
  process.removeListener('SIGTERM', stop)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await server?.close()
}
