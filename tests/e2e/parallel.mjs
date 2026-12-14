// Die ganze E2E-Suite in Teilen zugleich (`npm run test:e2e:parallel`): die erste Stufe in
// `--jobs` Teilen (Playwright `--shard`), daneben die übrigen Stufen nacheinander in einem Lauf.
// Jeder Teil startet tests/e2e/run.mjs mit eigenem Testprofil und eigener App; alle schreiben
// in denselben Protokollordner. Vorher bauen: `npm run build:e2e`.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile } from 'node:fs/promises'
import { availableParallelism, freemem } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { MAX_REPEATS, e2eJobs, e2eParts, failedTests } from '../../scripts/lib/e2e-plan.mjs'

const requested = process.argv.find((arg) => arg.startsWith('--jobs='))?.slice('--jobs='.length)
const jobs = e2eJobs(requested, { cores: availableParallelism(), freeBytes: freemem() })
const artifacts = resolve(import.meta.dirname, '../../artifacts/e2e')
await mkdir(artifacts, { recursive: true })
const shared = await mkdtemp(join(artifacts, 'run-'))
console.log(`E2E in ${jobs} Teilen der ersten Stufe, daneben die übrigen Stufen. Protokolle: ${shared}`)

/** Startet tests/e2e/run.mjs; jede Zeile trägt `label` davor, damit sich die Ausgaben lesen lassen. */
async function runPart(label, args, env) {
  const child = spawn(process.execPath, [join(import.meta.dirname, 'run.mjs'), ...args], {
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  for (const stream of [child.stdout, child.stderr])
    createInterface({ input: stream }).on('line', (line) => console.log(`[${label}] ${line}`))
  const [code] = await once(child, 'close')
  return code
}

const started = Date.now()
const parts = e2eParts(jobs)
const results = await Promise.all(
  parts.map(async ({ label, args }) => {
    // Die Apps teilen sich einen Bildschirm: Fokus emulieren, sonst nehmen sie ihn sich gegenseitig.
    const code = await runPart(label, args, { MINIMAP_E2E_ARTIFACTS: shared, MINIMAP_E2E_FOCUS_EMULATION: '1' })
    return { label, code, seconds: Math.round((Date.now() - started) / 1000) }
  })
)

for (const { label, code, seconds } of results)
  console.log(`${label}: ${code === 0 ? 'grün' : `Exit ${code}`} nach ${seconds} s`)
console.log(
  `Gesamt: ${Math.round((Date.now() - started) / 1000)} s. Zeiten je Datei: node scripts/measure/e2e-timings.mjs ${shared}`
)
if (results.every(({ code }) => code === 0)) process.exit(0)

/**
 * Gescheiterte Fälle der ersten Stufe laufen danach einzeln und ohne Last noch einmal, mit
 * echtem Fokus. Einzeln grün heißt: unter Last gescheitert. Der Lauf gilt dann als grün, die
 * Fälle stehen in der Ausgabe. Scheitert ein anderer Teil oder einer einzeln, bleibt er rot.
 */
const failed = []
for (const [index, { code, label }] of results.entries()) {
  if (code === 0) continue
  const shard = parts[index]?.args
    .find((arg) => arg.startsWith('--shard='))
    ?.split('/')[0]
    ?.slice('--shard='.length)
  const report = shard ? await readFile(join(shared, `fake-${shard}-result.json`), 'utf8').catch(() => '{}') : '{}'
  const found = failedTests(JSON.parse(report))
  if (!found.length) {
    console.log(`${label} scheiterte ohne einzelnen Fall: kein Wiederholen.`)
    process.exit(1)
  }
  failed.push(...found)
}
if (failed.length > MAX_REPEATS) {
  console.log(`${failed.length} Fälle gescheitert, mehr als ${MAX_REPEATS}: kein Wiederholen.`)
  process.exit(1)
}
const again = join(shared, 'wiederholt')
await mkdir(again, { recursive: true })
for (const { title } of failed) {
  console.log(`Einzeln wiederholt: ${title}`)
  const code = await runPart('einzeln', ['--stage=fake'], { MINIMAP_E2E_ARTIFACTS: again, MINIMAP_E2E_GREP: title })
  if (code !== 0) {
    console.log(`Auch einzeln rot: ${title}`)
    process.exit(1)
  }
}
console.log(
  `Unter Last gescheitert, einzeln grün (${failed.length}):\n${failed.map(({ file, title }) => `  ${file} › ${title}`).join('\n')}`
)
process.exit(0)
