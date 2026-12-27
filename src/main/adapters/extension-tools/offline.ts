/**
 * Die Werkzeuge „extensions“, die ohne App arbeiten (erweiterungen/17, Q35, Q36): Gerüst aus der Vorlage
 * (`packages/extension-api/template`, erweiterungen/09), Prüfen von `extension.json` mit `readManifest` und Bauen mit
 * dem Build der Vorlage im Ordner der Erweiterung, nie im Repository von Minimap. Jedes liefert einen Wert oder einen
 * Grund aus `EXTENSION_TOOL_REASONS`; geschrieben wird nur über `writeTarget`.
 *
 * Das Gerüst bringt das Typenpaket als Kopie unter `vendor/extension-api/` mit (`./vendor.ts`, erweiterungen/13): Es
 * kommt aus dem Ordner über der Vorlage (`packages/extension-api/`), damit `npm install` ohne Registry geht.
 *
 * Gelesen und geschrieben wird am festgehaltenen Ort (`pinned`, agenten-zugriff/65, M2-68): Der Ordner ist schon
 * aufgelöst und geprüft; tauscht jemand danach einen Verweis hinein, führt nichts mehr hinaus. Der Bau selbst ist ein
 * eigener Prozess und geht über Pfade.
 *
 * Bauen startet `vite build` aus `node_modules` des Ordners mit `node` aus `PATH`, dem Node, das der Nutzer für
 * `npm install` ohnehin braucht; fehlt vite, sagt das Werkzeug `dependencies-missing` und installiert nichts, fehlt
 * Node, `node-missing`. Nie mit dem Programm der App als Node (Spec-Review P1-9): Das Paket schaltet die Fuse
 * `runAsNode` ab, und ein Bau führt Code aus dem Ordner aus, den das Programm der App nicht tragen soll. Was der Build selbst schreibt, bestimmt die
 * `vite.config.ts` im Ordner; danach prüft das Werkzeug, dass die Bündel des Manifests im Ordner liegen.
 */
import { spawn } from 'node:child_process'
import { readdir, readFile, realpath, stat } from 'node:fs/promises'
import { basename, dirname, join, relative, sep } from 'node:path'
import { absolutePath, entryPath, type AbsolutePath } from '../../../shared/brands'
import { MANIFEST_FILE, readManifest, type ExtensionManifest } from '../../../shared/extension-api/manifest'
import type { FileReason } from '../../../shared/file-problem'
import type { ExtensionToolAnswer } from '../../../shared/extension-tools/tools'
import { isRecord } from '../../../shared/util/as-object'
import { parsedJson } from '../../../shared/workflow/repo-config'
import { environmentFiles } from '../node-files/text-files'
import { inside, writeTarget } from './folder'
import { vendoredPackage } from './vendor'

/** Der Datei-Port, der keinem Tausch folgt. Ob der Ordner überhaupt offen ist, fragte `extensionFolder`. */
const pinned = environmentFiles.guarded!(async () => false)
const MANIFEST_ENTRY = entryPath(MANIFEST_FILE)
const MANIFEST_REASONS: Partial<Record<FileReason, 'outside' | 'not-json'>> = {
  outside: 'outside',
  'not-text': 'not-json'
}

/** Ordner der Vorlage, die das Gerüst nicht übernimmt. */
const SKIPPED = new Set(['node_modules', 'dist'])

/** So viel vom Ende der Ausgabe des Builds kommt zurück. */
const OUTPUT_TAIL = 4000

/** So lange darf ein Build dauern. */
const BUILD_MS = 120_000

/** Das Programm des Baus, gesucht in `PATH`. */
const NODE = 'node'

/**
 * Startet `command args` in `cwd`; liefert den Code beim Ende und die Ausgabe (stdout und stderr gemischt), oder
 * `node-missing`, wenn es das Programm nicht gibt.
 */
export type RunBuild = (
  command: string,
  args: string[],
  cwd: string
) => Promise<{ code: number | null; output: string } | { reason: 'node-missing' }>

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
  if (path !== MANIFEST_FILE && path !== 'package.json') return text
  const json = parsedJson(text)
  if (!isRecord(json)) return undefined
  const own = path === MANIFEST_FILE ? { ...json, id, name } : { ...json, name: `minimap-extension-${id}` }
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

/** Legt den Ordner der Erweiterung an, wenn er noch fehlt. */
async function madeFolder(folder: string): Promise<boolean> {
  let above = folder
  while (dirname(above) !== above && !(await stat(above).catch(() => undefined))) above = dirname(above)
  if (above === folder) return true
  const missing = relative(above, folder).split(sep)
  const made = await pinned.makeFolder(absolutePath(above), entryPath(...missing), { parents: true })
  return typeof made === 'string'
}

/** Schreibt eine neue Datei des Gerüsts samt ihren Ordnern. */
async function written(root: AbsolutePath, file: string, text: string): Promise<boolean> {
  const parent = dirname(file)
  const made = parent === '.' || (await pinned.makeFolder(root, entryPath(parent), { parents: true }))
  if (typeof made === 'object') return false
  return 'version' in (await pinned.createExclusive(root, entryPath(file), text))
}

/** Schreibt alle Dateien des Gerüsts; beim ersten Fehler hört es auf. */
async function filled(folder: string, files: readonly string[], texts: ReadonlyMap<string, string>): Promise<boolean> {
  if (!(await madeFolder(folder))) return false
  for (const file of files) if (!(await written(absolutePath(folder), file, texts.get(file) ?? ''))) return false
  return true
}

/** Legt das Gerüst aus der Vorlage im Ordner an; ist schon ein Manifest da, `exists`. */
export async function scaffold(
  folder: string,
  template: string | undefined,
  name?: string
): Promise<ExtensionToolAnswer> {
  const files = template ? await templateFiles(template) : undefined
  const vendored = template ? await vendoredPackage(dirname(template)) : undefined
  if (!template || !files?.includes(MANIFEST_FILE) || !vendored) return refused('no-template')
  const manifest = await pinned.kind(absolutePath(folder), MANIFEST_ENTRY)
  if (typeof manifest === 'string') return refused('exists')
  const id = basename(folder)
  const copies = new Map(vendored.map(({ file, text }) => [file, text]))
  const all = [...files, ...copies.keys()]
  for (const file of all) {
    const target = await writeTarget(folder, file)
    if ('reason' in target) return refused(target.reason, { file })
  }
  try {
    const texts = await scaffoldTexts(template, files, copies, { id, name: name ?? id })
    if ('reason' in texts) return refused(texts.reason, { file: texts.file })
    if (!(await filled(folder, all, texts))) return refused('failed')
  } catch {
    return refused('failed')
  }
  return { ok: true, result: { id, files: all } }
}

/** Liest und prüft `extension.json`; die Kennung muss der Name des Ordners sein. */
export async function manifestIn(folder: string): Promise<{ manifest: ExtensionManifest } | ExtensionToolAnswer> {
  const found = await pinned.readText(absolutePath(folder), MANIFEST_ENTRY)
  if ('reason' in found) return refused(MANIFEST_REASONS[found.reason] ?? 'missing')
  const { text } = found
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

export async function build(folder: string, run: RunBuild = runBuild): Promise<ExtensionToolAnswer> {
  const read = await manifestIn(folder)
  if (!('manifest' in read)) return read
  const vite = join(folder, 'node_modules', 'vite', 'bin', 'vite.js')
  if (!(await stat(vite).catch(() => undefined))) return refused('dependencies-missing')
  const ran = await run(NODE, [vite, 'build'], folder)
  if ('reason' in ran) return refused(ran.reason)
  const { code, output } = ran
  if (code !== 0) return refused('build-failed', { output: tail(output) })
  const entries = [read.manifest.renderer, read.manifest.main].filter((entry) => entry !== undefined)
  for (const entry of entries) if (!(await bundleInside(folder, entry))) return refused('no-bundle', { entry })
  return { ok: true, result: { built: entries, output: tail(output) } }
}

/** Der echte Build: ein Kindprozess mit Frist; ohne das Programm (`ENOENT`) `node-missing`. */
const runBuild: RunBuild = (command, args, cwd) =>
  new Promise((done) => {
    let output = ''
    const child = spawn(command, args, {
      cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: BUILD_MS,
      windowsHide: true
    })
    const add = (chunk: Buffer) => void (output = tail(output + chunk.toString('utf8')))
    child.stdout.on('data', add)
    child.stderr.on('data', add)
    child.once('error', (error: NodeJS.ErrnoException) =>
      done(error.code === 'ENOENT' ? { reason: 'node-missing' } : { code: null, output })
    )
    child.once('close', (code) => done({ code, output }))
  })
