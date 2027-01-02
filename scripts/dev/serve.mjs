// npm run serve -- [--probe] --folder <Projekt> [--folder <Projekt> …] [--remote] [--pair]
// `minimap serve` aus dem Quellstand, ohne Paket (remote-control/147). Braucht einen Bau: `npm run build`.
// `--probe`: eigenes Profil unter artifacts/tmp/server-probe, neben der laufenden App; Chats und Geräte der App gibt es
// dort nicht. Ohne `--probe` gilt das Profil der App, und sie muss beendet sein.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { bundleProgram } from '../lib/node-sea.mjs'

const root = resolve(import.meta.dirname, '../..')
const app = join(root, 'out/main/index.js')
if (!existsSync(app) || !existsSync(join(root, 'out/phone/index.html'))) {
  console.error('Es fehlt der Bau. Zuerst: npm run build')
  process.exit(1)
}
const given = process.argv.slice(2)
const args = given.filter((arg) => arg !== '--probe')
const profile = given.includes('--probe') ? join(root, 'artifacts/tmp/server-probe') : undefined
if (profile) mkdirSync(profile, { recursive: true })
const program = {
  file: String(createRequire(import.meta.url)('electron')),
  args: [root],
  last: profile ? [`--user-data-dir=${profile}`, '--serve-probe'] : []
}
const doorFile = profile && join(profile, 'agent-api', 'door.json')
const cli = join(root, 'artifacts/cli/minimap-dev.cjs')
await bundleProgram(join(import.meta.dirname, 'serve-entry.mjs'), cli)
// Strg+C und das Ende des Terminals beantwortet die CLI selbst; dieser Prozess wartet nur auf sie.
process.on('SIGINT', () => {})
const child = spawn(process.execPath, [cli, 'serve', ...args], {
  stdio: 'inherit',
  // `npm run` wechselt in den Ordner des Pakets; Ordner meint der Nutzer von dort, wo er tippt.
  cwd: process.env.INIT_CWD ?? process.cwd(),
  env: { ...process.env, MINIMAP_DEV_SERVE: JSON.stringify({ program, doorFile }) }
})
const [code] = await once(child, 'exit')
process.exitCode = code ?? 1
