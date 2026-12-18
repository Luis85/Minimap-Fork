/**
 * Liest die Quelldateien eines Imports fremder Anforderungen
 * (.scratch/workflow-board/specs/anforderungen-importieren.md): Name, Frontmatter
 * und Text je Datei, ohne zu schreiben. Die Frontmatter liest YAML im
 * Failsafe-Schema, damit jeder Wert Text bleibt (`pbl-id: 007` behält die
 * Nullen, Daten bleiben wie geschrieben). Ungültige Frontmatter gilt als leer.
 */
import * as v from 'valibot'
import { parseDocument } from 'yaml'
import { splitHead } from '../../frontmatter'
import { stripBom, toLf } from '../../text-shape'
import { compareText } from '../../util/compare'

/** Eine Datei der Quelle: Pfad relativ zur Quelle mit `/`, dazu ihr Text. */
export interface ImportSourceFile {
  path: string
  text: string
}

/** Ein Feld der Frontmatter als Text, in der Reihenfolge der Datei. */
export interface ImportOriginField {
  key: string
  value: string
}

/** Eine gelesene Quelldatei. */
export interface ImportEntry {
  /** Relativ zur Quelle, mit `/`, in NFC. */
  path: string
  /** Dateiname ohne `.md`: der Name, unter dem Wikilinks die Datei finden. */
  name: string
  /** Die Felder der Frontmatter, leer ohne oder bei ungültiger Frontmatter. */
  data: Readonly<Record<string, unknown>>
  /** Der Text ohne Frontmatter, mit LF, ohne Leerzeilen am Anfang und Leerraum am Ende. */
  body: string
}

/** Ordner einer Quelle, die der Import nie liest, in jeder Tiefe (Spec Entscheidung 9). */
export const SKIPPED_SOURCE_FOLDERS: readonly string[] = ['.obsidian', '.trash', '.git', 'node_modules']

/** Liest der Import diese Datei? Nur Markdown (`.md`, ohne Groß- und Kleinschreibung). */
export const isSourceMarkdown = (name: string): boolean => /\.md$/i.test(name)

/** Größer liest der Import keine Frontmatter (wie bei Agentenprofilen). */
const MAX_FRONTMATTER = 65536

const frontmatterSchema = v.record(v.string(), v.unknown())
const textSchema = v.string()
const listSchema = v.array(v.unknown())

/** Ein Pfad mit `/`, ohne `./` und `/` am Anfang, in NFC. */
export function importPath(path: string): string {
  return path
    .normalize('NFC')
    .replace(/\\/g, '/')
    .replace(/^(?:\.\/|\/)+/, '')
}

/** Der Name einer Datei: letzter Teil des Pfads ohne `.md`. */
function fileName(path: string): string {
  return (path.split('/').at(-1) ?? '').replace(/\.md$/i, '')
}

function readData(yaml: string): Record<string, unknown> {
  if (yaml.length > MAX_FRONTMATTER) return {}
  try {
    const document = parseDocument(yaml, { schema: 'failsafe', uniqueKeys: true })
    if (document.errors.length) return {}
    const parsed = v.safeParse(frontmatterSchema, document.toJS({ maxAliasCount: 0 }))
    return parsed.success ? parsed.output : {}
  } catch {
    // Aliase und Ähnliches: ungültig, also leer.
    return {}
  }
}

/** Liest eine Quelldatei. */
export function readImportEntry(file: ImportSourceFile): ImportEntry {
  const path = importPath(file.path)
  const text = toLf(stripBom(file.text))
  const head = splitHead(text)
  return {
    path,
    name: fileName(path),
    data: head ? readData(head.yaml) : {},
    body: (head ? head.body : text).replace(/^(?:[ \t]*\n)+/, '').trimEnd()
  }
}

/**
 * Schon gelesene Dateien je Objekt: Übersicht und Plan (und jeder neue Plan
 * nach einer Änderung der Zuordnung) lesen dieselben Dateien, das YAML wird
 * nur einmal geparst. Ein geänderter Text oder Pfad liest neu.
 */
const cache = new WeakMap<ImportSourceFile, { path: string; text: string; entry: ImportEntry }>()

function cachedEntry(file: ImportSourceFile): ImportEntry {
  const known = cache.get(file)
  if (known && known.path === file.path && known.text === file.text) return known.entry
  const entry = readImportEntry(file)
  cache.set(file, { path: file.path, text: file.text, entry })
  return entry
}

/** Liest alle Quelldateien, sortiert nach Pfad: Der Plan hängt nicht von der Reihenfolge der Eingabe ab. */
export function readImportEntries(files: readonly ImportSourceFile[]): ImportEntry[] {
  return files.map(cachedEntry).sort((a, b) => compareText(a.path, b.path))
}

/**
 * Ein Wert als ein Text: Text bleibt, eine Liste gibt ihren ersten Text, alles
 * andere ist leer. `parent: [[Name]]` ohne Anführungszeichen ist in YAML eine
 * verschachtelte Liste und ergibt so `Name`.
 */
export function firstText(value: unknown): string {
  const text = v.safeParse(textSchema, value)
  if (text.success) return text.output.trim()
  const list = v.safeParse(listSchema, value)
  if (!list.success) return ''
  for (const item of list.output) {
    const found = firstText(item)
    if (found) return found
  }
  return ''
}

/** Der Text eines Felds, leer ohne Feld. */
export function fieldValue(entry: ImportEntry, key: string): string {
  return Object.hasOwn(entry.data, key) ? firstText(entry.data[key]) : ''
}

/** Ein Wert zum Lesen: Listen mit Komma, `[[Name]]` ohne Anführungszeichen wieder als Wikilink. */
function displayValue(value: unknown): string {
  const text = v.safeParse(textSchema, value)
  if (text.success) return text.output
  const list = v.safeParse(listSchema, value)
  if (list.success) {
    const [only] = list.output
    const inner = list.output.length === 1 ? v.safeParse(v.tuple([textSchema]), only) : undefined
    if (inner?.success) return `[[${inner.output[0]}]]`
    return list.output.map(displayValue).join(', ')
  }
  const record = v.safeParse(frontmatterSchema, value)
  if (record.success) {
    return Object.entries(record.output)
      .map(([key, item]) => `${key}: ${displayValue(item)}`)
      .join('; ')
  }
  return ''
}

/** Die Felder der Frontmatter ohne `omit`, als Text in der Reihenfolge der Datei. */
export function originFields(entry: ImportEntry, omit: readonly string[]): ImportOriginField[] {
  return Object.entries(entry.data)
    .filter(([key]) => !omit.includes(key))
    .map(([key, value]) => ({ key, value: displayValue(value) }))
}
