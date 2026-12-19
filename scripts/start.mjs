import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tscBin = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc')
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')

function run(args) {
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    stdio: 'inherit',
  })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

run([tscBin, '--noEmit'])
run([viteBin, 'build'])

await import('../server/index.mjs')
