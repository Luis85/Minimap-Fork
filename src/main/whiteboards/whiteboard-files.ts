/**
 * Whiteboards als `.canvas` im Ordner der Umgebung speichern, auflisten und lesen (app-whiteboards/05, 06). Keine
 * vorhandene Datei wird ohne Rückfrage überschrieben: Eine neue entsteht nur, wo nichts liegt, eine vorhandene wird nur
 * gegen den gelesenen Stand geschrieben. Wo neue Dateien liegen, bestimmt der Hauptprozess; eine schon gespeicherte
 * nennt die Oberfläche, geöffnet und geschrieben wird nur eine `.canvas` in der Umgebung.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { Board } from '../../shared/whiteboard/board'
import { readWhiteboard, whiteboardText, type ReadWhiteboard } from '../../shared/whiteboard/file'
import { countedName, isWhiteboardName, nameFromTitle, WHITEBOARD_EXTENSION } from '../../shared/whiteboard/file-name'
import {
  WHITEBOARD_BYTES,
  type ListedWhiteboard,
  type UnreadableWhiteboard,
  type WhiteboardFile,
  type WhiteboardList,
  type WhiteboardPage,
  type WhiteboardReason,
  type WhiteboardSave,
  type WhiteboardTarget
} from '../../shared/whiteboard/saved'
import { PARALLEL_READS } from '../environment'
import type { EnvironmentFiles, UpdateOptions } from '../ports/environment-files'
import { whiteboardLocation } from './location'

/** So weit zählt der Name einer Seite. */
const MAX_COUNT = 1_000

type Files = Pick<EnvironmentFiles, 'list' | 'readText' | 'update' | 'makeFolder'>
type Problem = { reason: WhiteboardReason }
type ListedFile = { listed: ListedWhiteboard } | { unreadable: UnreadableWhiteboard }

const nameOf = (path: EntryPath): string => (path.split('/').at(-1) ?? '').slice(0, -WHITEBOARD_EXTENSION.length)
const byteLength = (text: string): number => Buffer.byteLength(text, 'utf8')
/** Windows und macOS unterscheiden Groß und klein meist nicht; hier gilt das überall als derselbe Name. */
const folded = (name: string): string => name.normalize('NFC').toLowerCase()

/**
 * Der Eintrag einer schon gespeicherten Datei, wie die Oberfläche ihn nennt; nur eine `.canvas` der Umgebung. Welche
 * Namen das System kennt, prüft der Port.
 */
function savedEntry(path: string): EntryPath | undefined {
  if (/^[a-z]:[\\/]/i.test(path)) return undefined
  const entry = childEntry(ROOT_ENTRY, ...path.split('/'))
  return entry?.toLowerCase().endsWith(WHITEBOARD_EXTENSION) ? entry : undefined
}

export function createWhiteboardFiles({ files }: { files: Files }) {
  /** Je Umgebung, was die letzte Liste las, mit dem Stempel der Datei: Nur Geändertes wird neu gelesen. */
  const known = new Map<AbsolutePath, ReadonlyMap<EntryPath, { stamp: string; found: ListedFile }>>()

  async function read(
    environment: AbsolutePath,
    path: string
  ): Promise<{ file: WhiteboardFile; read: Exclude<ReadWhiteboard, Problem> } | Problem> {
    const entry = savedEntry(path)
    if (!entry) return { reason: 'outside' }
    const text = await files.readText(environment, entry, { maxBytes: WHITEBOARD_BYTES })
    if ('reason' in text) return text
    const found = readWhiteboard(text.text)
    if ('reason' in found) return found
    return { file: { path: entry, name: nameOf(entry), version: text.version }, read: found }
  }

  /** Eine gespeicherte Datei mit ihrer Zeichnung. */
  async function open(
    environment: AbsolutePath,
    path: string
  ): Promise<{ file: ListedWhiteboard; board: Board } | Problem> {
    const found = await read(environment, path)
    if ('reason' in found) return found
    const { page, board } = found.read
    return { file: { ...found.file, ...(page && { page }) }, board }
  }

  /** `undefined`: Die Datei ist seit dem Auflisten fort. */
  async function listedFile(environment: AbsolutePath, path: EntryPath): Promise<ListedFile | undefined> {
    const found = await open(environment, path)
    if (!('reason' in found)) return { listed: found.file }
    return found.reason === 'missing' ? undefined : { unreadable: { path, name: nameOf(path), reason: found.reason } }
  }

  /** Die Dateien am Speicherort, die ein Whiteboard sein können, mit ihrem Stempel; ohne Ordner keine. */
  async function candidates(
    environment: AbsolutePath
  ): Promise<{ path: EntryPath; stamp: string | undefined }[] | Problem> {
    const folder = await whiteboardLocation(files, environment)
    if (typeof folder === 'object') return folder
    const entries = await files.list(environment, folder, { stamps: true })
    if ('reason' in entries) return entries.reason === 'missing' ? [] : entries
    return entries
      .filter(({ name, kind }) => kind === 'file' && name.toLowerCase().endsWith(WHITEBOARD_EXTENSION))
      .flatMap(({ name, stamp }) => {
        const path = childEntry(folder, name)
        return path ? [{ path, stamp }] : []
      })
      .sort((a, b) => a.path.localeCompare(b.path))
  }

  /** Alle Whiteboards am Speicherort. Was sich nicht lesen lässt, steht mit seinem Grund daneben. */
  async function list(environment: AbsolutePath): Promise<WhiteboardList | Problem> {
    const wanted = await candidates(environment)
    if ('reason' in wanted) return wanted
    const before = known.get(environment)
    const now = new Map<EntryPath, { stamp: string; found: ListedFile }>()
    const result: WhiteboardList = { files: [], unreadable: [] }
    for (let next = 0; next < wanted.length; next += PARALLEL_READS) {
      const batch = await Promise.all(
        wanted.slice(next, next + PARALLEL_READS).map(async ({ path, stamp }) => {
          const cached = before?.get(path)
          const found = cached && cached.stamp === stamp ? cached.found : await listedFile(environment, path)
          return { path, stamp, found }
        })
      )
      for (const { path, stamp, found } of batch) {
        if (!found) continue
        if ('listed' in found) result.files.push(found.listed)
        else result.unreadable.push(found.unreadable)
        // Ein Lesefehler kann beim nächsten Mal vorbei sein, ohne dass sich die Datei ändert.
        if (stamp !== undefined && !('unreadable' in found && found.unreadable.reason === 'failed'))
          now.set(path, { stamp, found })
      }
    }
    known.set(environment, now)
    return result
  }

  async function write(
    environment: AbsolutePath,
    entry: EntryPath,
    { board, page }: { board: Board; page: WhiteboardPage | undefined },
    options: UpdateOptions
  ): Promise<WhiteboardFile | Problem> {
    let refusal: WhiteboardReason | undefined
    const result = await files.update(
      environment,
      entry,
      // Ohne Datei `undefined` (mit `create` oder `absent`).
      (current: string | undefined) => {
        const next = whiteboardText(board, { current, page })
        if ('reason' in next) refusal = next.reason
        else if (byteLength(next.text) > WHITEBOARD_BYTES) refusal = 'too-large'
        else return next.text
        return undefined
      },
      { ...options, maxBytes: WHITEBOARD_BYTES }
    )
    if (refusal) return { reason: refusal }
    if ('reason' in result) return result
    return { path: entry, name: nameOf(entry), version: result.version }
  }

  /** Der Speicherort, angelegt, mit den Namen, die dort vergeben sind: jede Art von Eintrag, lesbar oder nicht. */
  async function prepared(environment: AbsolutePath): Promise<{ folder: EntryPath; taken: Set<string> } | Problem> {
    const folder = await whiteboardLocation(files, environment)
    if (typeof folder === 'object') return folder
    const made = await files.makeFolder(environment, folder, { parents: true })
    if (typeof made === 'object') return made
    const entries = await files.list(environment, folder)
    if ('reason' in entries) return entries
    return { folder, taken: new Set(entries.map(({ name }) => folded(name))) }
  }

  /** Legt eine Datei unter dem ersten freien der `names` an; `exists`, wenn alle vergeben sind. */
  async function create(
    environment: AbsolutePath,
    names: readonly string[],
    content: { board: Board; page: WhiteboardPage | undefined }
  ): Promise<WhiteboardFile | Problem> {
    if (!names.every(isWhiteboardName)) return { reason: 'invalid-name' }
    const place = await prepared(environment)
    if ('reason' in place) return place
    for (const name of names) {
      const entry = childEntry(place.folder, `${name}${WHITEBOARD_EXTENSION}`)
      if (!entry) return { reason: 'invalid-name' }
      if (place.taken.has(folded(`${name}${WHITEBOARD_EXTENSION}`))) continue
      // Entstand sie eben erst, sagt es das Schreiben.
      const made = await write(environment, entry, content, { expect: 'absent' })
      if (!('reason' in made) || made.reason !== 'exists') return made
    }
    return { reason: 'exists' }
  }

  function createForPage(
    environment: AbsolutePath,
    page: WhiteboardPage,
    board: Board
  ): Promise<WhiteboardFile | Problem> {
    const name = nameFromTitle(page.title)
    const names = Array.from({ length: MAX_COUNT }, (_, at) => countedName(name, at + 1))
    return create(environment, names, { board, page })
  }

  async function saveTo(
    environment: AbsolutePath,
    { path, version, page }: Extract<WhiteboardTarget, { kind: 'file' }>,
    board: Board
  ): Promise<WhiteboardFile | Problem> {
    const entry = savedEntry(path)
    if (!entry) return { reason: 'outside' }
    if (version !== null) return write(environment, entry, { board, page }, { expect: { version } })
    // Nach der Rückfrage: Auch wenn die Datei samt Ordner inzwischen fehlt, geht die Zeichnung nicht verloren.
    const folder = childEntry(ROOT_ENTRY, ...entry.split('/').slice(0, -1))
    const made = folder && (await files.makeFolder(environment, folder, { parents: true }))
    if (typeof made === 'object') return made
    return write(environment, entry, { board, page }, { create: true })
  }

  /** Schreibt ein Whiteboard; scheitert es, bleibt jede Datei, wie sie war. */
  function save(environment: AbsolutePath, { board, target }: WhiteboardSave): Promise<WhiteboardFile | Problem> {
    switch (target.kind) {
      case 'new':
        return create(environment, [target.name], { board, page: undefined })
      case 'page':
        return createForPage(environment, target.page, board)
      case 'file':
        return saveTo(environment, target, board)
    }
  }

  return { list, open, save }
}

export type WhiteboardFiles = ReturnType<typeof createWhiteboardFiles>
