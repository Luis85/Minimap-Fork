/**
 * Hilfen der Umzugsprobe (release/09): legt ein erfundenes Beispielprofil aus `fixtures/profile-migration/` in einen
 * Ordner und liest ihn danach wieder. Ordner stehen in den Beispielen als Platzhalter, denn jedes System schreibt sie anders:
 *
 * - `{{ordner:<Pfad>}}`: der volle Pfad, wie ihn die App speichert,
 * - `{{schluessel:<Pfad>}}`: derselbe Pfad als Schlüssel (`folderKey`), unter Windows klein und mit `/`,
 * - `{{pruefwert:<Pfad>}}`: der SHA-256 des Pfads, `{{kurzwert:<Pfad>}}`: der Anfang dessen des Schlüssels.
 *
 * In Dateinamen stehen `pruefwert-a` und `kurzwert-a` für den Ordner `A`, mit `b` für `B`.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { markOf } from '@src/main/adapters/app-data/native-history-tail'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { folderKey, pathPlatformFor } from '@src/shared/path-containment'

export const FIXTURES = join(import.meta.dirname, '../../../../fixtures/profile-migration')
export const paths = pathPlatformFor(process.platform)

const HOME = process.platform === 'win32' ? 'C:\\Heim' : '/heim'
export const folder = (path: string): AbsolutePath => absolutePath(join(HOME, ...path.split('/')))
/** Der eine Ordner hat Leerzeichen und Umlaut im Namen, der andere nicht. */
export const A = folder('Projekt Übersicht')
export const B = folder('werkzeug')

const sha = (text: string): string => createHash('sha256').update(text).digest('hex')
/** Was für einen Ordner steht: sein Pfad, sein Schlüssel oder ein Prüfwert davon, je nachdem, wer es schreibt. */
const SPELLED: Readonly<Record<string, (path: AbsolutePath) => string>> = {
  ordner: (path) => path,
  schluessel: (path) => folderKey(path, paths),
  pruefwert: sha,
  kurzwert: (path) => sha(folderKey(path, paths)).slice(0, 32)
}

function filled(text: string): string {
  // Ein zusammengesetzter Schlüssel wie `["<Ordner>","a.md"]` ist selbst JSON: Der Pfad darin wird erst danach geschützt.
  if (text.startsWith('[')) {
    const parts: unknown = JSON.parse(text)
    if (Array.isArray(parts)) return JSON.stringify(parts.map(resolved))
  }
  return text.replaceAll(/\{\{([a-z]+):([^}]*)\}\}/g, (_all, kind: string, path: string) =>
    SPELLED[kind]!(folder(path))
  )
}

/** Ein Inhalt mit den Ordnern dieses Systems. */
export function resolved(value: unknown): unknown {
  if (typeof value === 'string') return value.includes('{{') ? filled(value) : value
  if (Array.isArray(value)) return value.map(resolved)
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(
    Object.entries(value).map(([key, one]) => [key.includes('{{') ? filled(key) : key, resolved(one)])
  )
}

/** Ein Journal ist JSON je Zeile, eine Sitzungsvorlage kein JSON: Ihre Klammern sind Variablen und bleiben. */
function withFolders(file: string, text: string): string {
  if (file.endsWith('.md')) return text
  const one = (json: string): string => JSON.stringify(resolved(JSON.parse(json)))
  return file.endsWith('.jsonl') ? text.trimEnd().split('\n').map(one).join('\n') + '\n' : one(text)
}

const DATABASE = '.sqlite.json'
interface StoredDatabase {
  userVersion: number
  schema: string[]
  /** Je Tabelle ihre Zeilen, in der Folge, in der sie einander brauchen. */
  rows: Record<string, Record<string, SQLInputValue>[]>
}

/** Eine Datenbank steht als JSON im Beispiel, damit man sie lesen und vergleichen kann. */
function databaseFrom(path: string, { userVersion, schema, rows }: StoredDatabase): void {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys=OFF; BEGIN')
  for (const statement of schema) db.exec(statement)
  for (const [table, entries] of Object.entries(rows))
    for (const entry of entries) {
      const marks = Object.keys(entry).map(() => '?')
      db.prepare(`INSERT INTO ${table}(${Object.keys(entry).join()}) VALUES(${marks.join()})`).run(
        ...Object.values(entry)
      )
    }
  db.exec(`PRAGMA user_version=${userVersion}; COMMIT`)
  db.close()
}

const WHOLE = 'native-sessions.json'
const TAIL = 'native-sessions-tail.json'
type ChatRows = { base: string; entries: Parameters<typeof markOf>[0] }

/**
 * Das Ende der Chats nennt den Prüfwert des Standes, auf den es folgt, und darin stehen Ordner. Unter Windows heißen sie
 * anders als beim Erzeugen; unter Linux und macOS bleibt der Prüfwert, den die ältere Fassung schrieb.
 */
function rebased(target: string): void {
  if (paths !== 'win32' || !existsSync(join(target, TAIL))) return
  const read = (name: string) => JSON.parse(readFileSync(join(target, name), 'utf8')) as ChatRows
  const tail = read(TAIL)
  if (tail.entries.length)
    writeFileSync(join(target, TAIL), JSON.stringify({ ...tail, base: markOf(read(WHOLE).entries) }, null, 2))
}

/** Eine feste Zeit: Der Umzug der Chats merkt sich Größe und Änderungszeit des alten Bestands. */
const WRITTEN = new Date(Date.UTC(2026, 11, 28, 12))
function dated(target: string): void {
  for (const name of [WHOLE, TAIL].filter((one) => existsSync(join(target, one))))
    utimesSync(join(target, name), WRITTEN, WRITTEN)
}

/** Legt das Beispielprofil `name` in den Ordner `target`; was dort lag, geht. */
export function layOut(name: string, target: string): void {
  const source = join(FIXTURES, name, 'profil')
  rmSync(target, { recursive: true, force: true, maxRetries: 3 })
  for (const entry of readdirSync(source, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const from = join(entry.parentPath, entry.name)
    const file = relative(source, from).replaceAll(/(pruefwert|kurzwert)-([ab])/g, (_all, kind: string, name: string) =>
      SPELLED[kind]!(name === 'a' ? A : B)
    )
    const text = readFileSync(from, 'utf8')
    const content = text.includes('{{') ? withFolders(file, text) : text
    mkdirSync(dirname(join(target, file)), { recursive: true, mode: 0o700 })
    if (file.endsWith(DATABASE))
      databaseFrom(join(target, file.slice(0, -'.json'.length)), JSON.parse(content) as StoredDatabase)
    else writeFileSync(join(target, file), content, { mode: 0o600 })
  }
  rebased(target)
  dated(target)
}

const PROTOCOL = 'logs/'

/** Der Text jeder Datei des Profils; ohne das Protokoll der App und die Sperren neben den Dateien. */
export function bytesIn(target: string): Record<string, string> {
  const found: Record<string, string> = {}
  for (const entry of readdirSync(target, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || /\.lock$|-(?:wal|shm)$/.test(entry.name)) continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(target, path).replaceAll('\\', '/')
    if (!name.startsWith(PROTOCOL)) found[name] = readFileSync(path, 'utf8')
  }
  return found
}

export type Entries = Record<string, unknown>
/** Je Bestand die Einträge mit ihrem Namen. */
export type Inventory = Record<string, Entries>

export const ROOTS = { A, B }

/** Eine Zeile je Ordner; einer ohne Eintrag fehlt. */
export function perRoot(read: (root: AbsolutePath) => unknown): Entries {
  return Object.fromEntries(
    Object.entries(ROOTS).flatMap(([name, root]) => {
      const found = read(root)
      return found === undefined || found === null ? [] : [[name, found]]
    })
  )
}

/** Scheitert ein Speicher, ist das der Befund. */
export function valueOf<T>(reply: { value: T } | { reason: unknown }): T {
  if ('reason' in reply) throw new Error(`Bestand nicht lesbar: ${String(reply.reason)}`)
  return reply.value
}

export const label = (root: string, name: string): string => `${root === A ? 'A' : 'B'} ${name}`

/** Legt statt des passenden Endes der Chats eines hin, das auf einen früheren Stand folgt. */
export function layStaleEnd(name: string, target: string): void {
  const text = readFileSync(join(FIXTURES, name, 'ende-passt-nicht', TAIL), 'utf8')
  writeFileSync(join(target, TAIL), withFolders(TAIL, text), { mode: 0o600 })
  dated(target)
}
