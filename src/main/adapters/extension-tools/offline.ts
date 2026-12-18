/**
 * Die Werkzeuge „extensions“, die ohne App arbeiten (erweiterungen/17, Q35, Q36): Gerüst aus der Vorlage
 * (`packages/extension-api/template`, erweiterungen/09), Prüfen von `extension.json` mit `readManifest` und Bauen mit
 * dem Build der Vorlage im Ordner der Erweiterung, nie im Repository von Minimap. Jedes liefert einen Wert oder einen
 * Grund aus `EXTENSION_TOOL_REASONS`; geschrieben wird nur über `writeTarget`.
 *
 * Das Gerüst bringt das Typenpaket als Kopie unter `vendor/extension-api/` mit (`./vendor.ts`, erweiterungen/13): Es
 * kommt aus dem Ordner über der Vorlage (`packages/extension-api/`), damit `npm install` ohne Registry geht.
 *
 * Bauen startet `vite build` aus `node_modules` des Ordners mit dem Programm des Servers als Node; fehlt es, sagt
 * das Werkzeug `dependencies-missing` und installiert nichts. Was der Build selbst schreibt, bestimmt die
 * `vite.config.ts` im Ordner; danach prüft das Werkzeug, dass die Bündel des Manifests im Ordner liegen.
 */
import { spawn } from 'node:child_process'
import { mkdir, readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { readManifest, type ExtensionManifest } from '../../../shared/extension-api/manifest'
import type { ExtensionToolAnswer } from '../../../shared/extension-tools/tools'
import { isRecord } from '../../../shared/util/as-object'
import { parsedJson } from '../../../shared/workflow/repo-config'
import { inside, writeTarget } from './folder'
import { vendoredPackage } from './vendor'

/** Ordner der Vorlage, die das Gerüst nicht übernimmt. */
const SKIPPED = new Set(['node_modules', 'dist'])

/** So viel vom Ende der Ausgabe des Builds kommt zurück. */
const OUTPUT_TAIL = 4000

/** So lange darf ein Build dauern. */
const BUILD_MS = 120_000

const MANIFEST = 'extension.json'

/** Startet `command args` in `cwd`; liefert den Code beim Ende und die Ausgabe (stdout und stderr gemischt). */
export type RunBuild = (
  command: string,
  args: string[],
  cwd: string
) => Promise<{ code: number | null; output: string }>

const refused = (reason: Extract<ExtensionToolAnswer, { reason: string }>['reason'], detail?: unknown) =>
  detail === undefined ? ({ reason } as const) : ({ reason, detail } as const)

async function templateFiles(template: string, at = ''): Promise<string[] | undefined> {
  const entries = await readdir(join(template, at), { withFileTypes: true }).catch(() => undefined)
  if (!entries) return undefined
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = at ? `${at}/${entry.name}` : entry.name
      if (entry.isDirectory()) return SKIPPED.has(entry.name) ? [] : ((await templateFiles(template, path)) ?? [])
      return entry.isFile() ? [path] : []
    })
  )
  return nested.flat()
}

/**
 * Der Inhalt einer Datei der Vorlage für diese Erweiterung: Kennung und Name in Manifest und Paket. `undefined`, wenn
 * eine der beiden kein JSON-Objekt ist.
 */
function personalized(path: string, text: string, id: string, name: string): string | undefined {
  if (path !== MANIFEST && path !== 'package.json') return text
  const json = parsedJson(text)
  if (!isRecord(json)) return undefined
  const own = path === MANIFEST ? { ...json, id, name } : { ...json, name: `minimap-extension-${id}` }
  return `${JSON.stringify(own, null, 2)}\n`
}

/** Die Texte aller Dateien des Gerüsts, bevor etwas geschrieben wird; sonst die Datei, die nicht passt. */
async function scaffoldTexts(
  template: string,
  files: readonly string[],
  vendored: ReadonlyMap<string, string>,
  { id, name }: { id: string; name: string }
): Promise<Map<string, string> | { reason: 'no-template'; file: string }> {
  const texts = new Map(vendored)
  // Die Kopie des Typenpakets geht vor, wie beim Schreiben.
  for (const file of files.filter((one) => !texts.has(one))) {
    const text = personalized(file, await readFile(join(template, file), 'utf8'), id, name)
    if (text === undefined) return { reason: 'no-template', file }
    texts.set(file, text)
  }
  return texts
}

/** Legt das Gerüst aus der Vorlage im Ordner an; ist schon ein Manifest da, `exists`. */
export async function scaffold(
  folder: string,
  template: string | undefined,
  name?: string
): Promise<ExtensionToolAnswer> {
  const files = template ? await templateFiles(template) : undefined
  const vendored = template ? await vendoredPackage(dirname(template)) : undefined
  if (!template || !files?.includes(MANIFEST) || !vendored) return refused('no-template')
  if (await stat(join(folder, MANIFEST)).catch(() => undefined)) return refused('exists')
  const id = basename(folder)
  const copies = new Map(vendored.map(({ file, text }) => [file, text]))
  const targets = []
  for (const file of [...files, ...copies.keys()]) {
    const target = await writeTarget(folder, file)
    if ('reason' in target) return refused(target.reason, { file })
    targets.push({ file, path: target.path })
  }
  try {
    const texts = await scaffoldTexts(template, files, copies, { id, name: name ?? id })
    if ('reason' in texts) return refused(texts.reason, { file: texts.file })
    for (const { file, path } of targets) {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, texts.get(file) ?? '', { flag: 'wx' })
    }
  } catch {
    return refused('failed')
  }
  return { ok: true, result: { id, files: [...files, ...copies.keys()] } }
}

/** Liest und prüft `extension.json`; die Kennung muss der Name des Ordners sein. */
export async function manifestIn(folder: string): Promise<{ manifest: ExtensionManifest } | ExtensionToolAnswer> {
  const text = await readFile(join(folder, MANIFEST), 'utf8').catch(() => undefined)
  if (text === undefined) return refused('missing')
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return refused('not-json')
  }
  const read = readManifest(json)
  if ('reason' in read) return refused('invalid-manifest', { issues: read.issues })
  if (read.manifest.id !== basename(folder)) return refused('invalid-manifest', { issues: ['id'] })
  return read
}

export async function validate(folder: string): Promise<ExtensionToolAnswer> {
  const read = await manifestIn(folder)
  if (!('manifest' in read)) return read
  const { id, version, renderer, main, events } = read.manifest
  return { ok: true, result: { valid: true, id, version, renderer, main, events: Object.keys(events) } }
}

const tail = (output: string): string => output.slice(-OUTPUT_TAIL)

/** Ein Bündel des Manifests nach dem Bau: da, und nach dem Auflösen von Links im Ordner. */
async function bundleInside(folder: string, entry: string): Promise<boolean> {
  const real = await realpath(join(folder, ...entry.split('/'))).catch(() => undefined)
  return real !== undefined && inside(folder, real)
}

export async function build(folder: string, execPath: string, run: RunBuild = runBuild): Promise<ExtensionToolAnswer> {
  const read = await manifestIn(folder)
  if (!('manifest' in read)) return read
  const vite = join(folder, 'node_modules', 'vite', 'bin', 'vite.js')
  if (!(await stat(vite).catch(() => undefined))) return refused('dependencies-missing')
  const { code, output } = await run(execPath, [vite, 'build'], folder)
  if (code !== 0) return refused('build-failed', { output: tail(output) })
  const entries = [read.manifest.renderer, read.manifest.main].filter((entry) => entry !== undefined)
  for (const entry of entries) if (!(await bundleInside(folder, entry))) return refused('no-bundle', { entry })
  return { ok: true, result: { built: entries, output: tail(output) } }
}

/** Der echte Build: ein Kindprozess mit Frist, Electron als Node (`ELECTRON_RUN_AS_NODE`). */
function runBuild(command: string, args: string[], cwd: string): Promise<{ code: number | null; output: string }> {
  return new Promise((done) => {
    let output = ''
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: BUILD_MS,
      windowsHide: true
    })
    const add = (chunk: Buffer) => void (output = tail(output + chunk.toString('utf8')))
    child.stdout.on('data', add)
    child.stderr.on('data', add)
    child.once('error', () => done({ code: null, output }))
    child.once('close', (code) => done({ code, output }))
  })
}
