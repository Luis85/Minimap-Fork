// Messung für `--affected` (testing/110), nur mit MINIMAP_E2E_IMPACT=1 (`node scripts/measure/e2e-impact.mjs`):
// welche Quelldateien unter `src/` jede Spec-Datei ausführt. Hauptprozess und Fenster zählen ab ihrem ersten
// Skript (tests/e2e/build/impact.ts). Das Gerüst holt die Zählung am Anfang
// einer neuen Spec-Datei und am Ende jedes Falls ab und schreibt sie je Worker nach `<Protokolle>/impact/`.
// Was vor dem ersten Fall eines Workers lief, gilt als Start und damit für alle Spec-Dateien.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { SourceMap } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { executedOffsets, lineStarts, positionAt, repoSource } from '../../../scripts/lib/e2e-impact.mjs'

const enabled = process.env.MINIMAP_E2E_IMPACT === '1'
const repo = resolve(import.meta.dirname, '../../..')
const e2eDir = resolve(import.meta.dirname, '..')
const out = () => process.env.MINIMAP_E2E_OUT ?? join(repo, 'out-e2e')

/** Zustand dieses Workers: Start, Quellen je Spec-Datei, die laufende Spec-Datei, die laufende App. */
const state = {
  startup: new Set(),
  /** @type {Map<string, Set<string>>} */
  specs: new Map(),
  /** @type {string | undefined} */
  current: undefined,
  /** @type {import('@playwright/test').ElectronApplication | undefined} */
  app: undefined
}

/** Der Name der Datei dieses Workers; die Prozessnummer allein kann sich über getrennte Läufe wiederholen. */
const worker = `${process.pid}-${Date.now().toString(36)}`

/** @type {Map<string, { starts: number[], map: SourceMap, dir: string } | null>} */
const scripts = new Map()

/** Die Datei im Bau zu einer URL der Coverage, sonst `undefined`. */
function builtFile(url) {
  if (url.startsWith('file:')) return fileURLToPath(url)
  if (url.startsWith('app://minimap/')) return join(out(), 'renderer', new URL(url).pathname)
  return undefined
}

function scriptOf(url) {
  if (!scripts.has(url)) {
    const file = builtFile(url)
    try {
      const text = file ? readFileSync(file, 'utf8') : undefined
      const payload = file ? JSON.parse(readFileSync(`${file}.map`, 'utf8')) : undefined
      scripts.set(
        url,
        text && payload ? { starts: lineStarts(text), map: new SourceMap(payload), dir: dirname(file) } : null
      )
    } catch {
      // Ohne Sourcemap (Preload, Pakete außerhalb des Baus) gibt es keine Zuordnung.
      scripts.set(url, null)
    }
  }
  return scripts.get(url)
}

/** Die Quelldateien unter `src/` zu einer Coverage (`Profiler.takePreciseCoverage`). */
function sourcesOf(coverage) {
  const files = new Set()
  for (const { url, functions } of coverage) {
    const script = scriptOf(url)
    if (!script) continue
    for (const offset of executedOffsets(functions)) {
      const { line, column } = positionAt(script.starts, offset)
      const source = script.map.findEntry(line, column)?.originalSource
      const file = source && repoSource(script.dir, source, repo)
      if (file) files.add(file)
    }
  }
  return files
}

/** Holt die Zählung von Hauptprozess und offenen Fenstern ab und rechnet sie `bucket` zu. */
async function take(bucket) {
  const app = state.app
  if (!app) return
  /** @type {any[]} */
  let coverage = []
  try {
    const taken = app.evaluate(() => globalThis.__minimapImpact?.())
    const late = new Promise((done) => setTimeout(() => done(undefined), 15_000))
    coverage = (await Promise.race([taken, late])) ?? []
  } catch {
    // Ein abgestürzter Hauptprozess liefert nichts mehr.
  }
  const files = sourcesOf(coverage)
  const target = bucket === undefined ? state.startup : (state.specs.get(bucket) ?? new Set())
  files.forEach((file) => target.add(file))
  if (bucket !== undefined) state.specs.set(bucket, target)
  save()
}

function save() {
  const dir = join(process.env.MINIMAP_E2E_ARTIFACTS ?? join(repo, 'artifacts/e2e'), 'impact')
  mkdirSync(dir, { recursive: true })
  const specs = Object.fromEntries([...state.specs].map(([spec, files]) => [spec, [...files].sort()]))
  writeFileSync(join(dir, `worker-${worker}.json`), JSON.stringify({ startup: [...state.startup].sort(), specs }))
}

/** Nach jedem Start der App: von ihr wird abgeholt. */
export function impactLaunched(app) {
  if (enabled) state.app = app
}

/** Vor dem Beenden der App: Was seit dem letzten Abholen lief, gehört der laufenden Spec-Datei. */
export async function impactClosing() {
  if (!enabled) return
  const started = Date.now()
  await take(state.current)
  if (process.env.MINIMAP_E2E_IMPACT_DEBUG) console.log(`[impact] Abholen vor dem Ende: ${Date.now() - started} ms`)
  state.app = undefined
}

/** Am Anfang eines Falls: Der erste Fall des Workers schließt den Start ab, eine neue Spec-Datei beginnt. */
export async function impactTestStarted(file) {
  if (!enabled) return
  const spec = relative(e2eDir, file).replace(/\\/g, '/')
  if (state.current === spec) return
  await take(state.current === undefined ? undefined : spec)
  state.current = spec
}

/** Am Ende eines Falls: Was lief, gehört seiner Spec-Datei. */
export async function impactTestEnded() {
  if (!enabled) return
  await take(state.current)
}
