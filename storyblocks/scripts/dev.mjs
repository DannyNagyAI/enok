// Starts the API server (restarting on changes) and the Vite dev server together.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const envFile = existsSync('.env') ? ['--env-file=.env'] : []

const procs = [
  spawn(process.execPath, [...envFile, '--experimental-strip-types', '--disable-warning=ExperimentalWarning', '--watch-path=server', 'server/index.ts'], {
    stdio: 'inherit',
    env: { ...process.env, STATIC_DIR: 'dist' },
  }),
  spawn('npx', ['vite'], { stdio: 'inherit', shell: process.platform === 'win32' }),
]

const stop = () => {
  for (const p of procs) p.kill()
  process.exit()
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
for (const p of procs) p.on('exit', (code) => code && stop())
