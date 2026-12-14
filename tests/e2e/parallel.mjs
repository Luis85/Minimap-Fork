// Die ganze E2E-Suite in Teilen zugleich (`npm run test:e2e:parallel`): die erste Stufe in
// `--jobs` Teilen (Playwright `--shard`), daneben die übrigen Stufen nacheinander in einem Lauf.
// Jeder Teil startet tests/e2e/run.mjs mit eigenem Testprofil und eigener App; alle schreiben
// in denselben Protokollordner. Vorher bauen: `npm run build:e2e`.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { availableParallelism, freemem } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { e2eJobs, e2eParts } from '../../scripts/lib/e2e-plan.mjs'

const requested = process.argv.find((arg) => arg.startsWith('--jobs='))?.slice('--jobs='.length)
const jobs = e2eJobs(requested, { cores: availableParallelism(), freeBytes: freemem() })
const artifacts = resolve(import.meta.dirname, '../../artifacts/e2e')
await mkdir(artifacts, { recursive: true })
const shared = await mkdtemp(join(artifacts, 'run-'))
console.log(`E2E in ${jobs} Teilen der ersten Stufe, daneben die übrigen Stufen. Protokolle: ${shared}`)

const started = Date.now()
const results = await Promise.all(
  e2eParts(jobs).map(async ({ label, args }) => {
    const child = spawn(process.execPath, [join(import.meta.dirname, 'run.mjs'), ...args], {
      // Die Apps teilen sich einen Bildschirm: Fokus emulieren, sonst nehmen sie ihn sich gegenseitig.
      env: { ...process.env, MINIMAP_E2E_ARTIFACTS: shared, MINIMAP_E2E_FOCUS_EMULATION: '1' },
      stdio: ['ignore', 'pipe', 'pipe']
    })
    // Jede Zeile mit ihrem Teil davor, damit sich die Ausgaben lesen lassen.
    for (const stream of [child.stdout, child.stderr])
      createInterface({ input: stream }).on('line', (line) => console.log(`[${label}] ${line}`))
    const [code] = await once(child, 'close')
    return { label, code, seconds: Math.round((Date.now() - started) / 1000) }
  })
)

for (const { label, code, seconds } of results)
  console.log(`${label}: ${code === 0 ? 'grün' : `Exit ${code}`} nach ${seconds} s`)
console.log(
  `Gesamt: ${Math.round((Date.now() - started) / 1000)} s. Zeiten je Datei: node scripts/measure/e2e-timings.mjs ${shared}`
)
process.exit(results.every(({ code }) => code === 0) ? 0 : 1)
