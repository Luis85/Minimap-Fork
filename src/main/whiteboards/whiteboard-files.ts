/**
 * Whiteboards als `.canvas` im Ordner der Umgebung speichern, auflisten und lesen (app-whiteboards/05, 06). Keine
 * vorhandene Datei wird ohne Rückfrage überschrieben: Eine neue entsteht nur, wo nichts liegt, eine vorhandene wird nur
 * gegen den gelesenen Stand geschrieben. Den Speicherort bestimmt der Hauptprozess, nie die Oberfläche.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { relativePath } from '../../shared/workflow/paths'
import type { Board } from '../../shared/whiteboard/board'
import { readWhiteboard, whiteboardText, type ReadWhiteboard } from '../../shared/whiteboard/file'
import { countedName, isWhiteboardName, nameFromTitle, WHITEBOARD_EXTENSION } from '../../shared/whiteboard/file-name'
import {
  WHITEBOARD_BYTES,
  type ListedWhiteboard,
  type WhiteboardFile,
  type WhiteboardPage,
  type WhiteboardReason,
  type WhiteboardSave,
  type WhiteboardTarget
} from '../../shared/whiteboard/saved'
import { PARALLEL_READS } from '../environment'
import type { EnvironmentFiles, UpdateOptions } from '../ports/environment-files'
import { whiteboardLocation } from './location'

/** So viele Dateien zeigt „Whiteboard öffnen“ höchstens, nach Namen. */
const MAX_LISTED = 1_000
/** So weit zählt der Name einer Seite. */
const MAX_COUNT = 1_000

type Files = Pick<EnvironmentFiles, 'list' | 'readText' | 'update' | 'makeFolder'>
type Problem = { reason: WhiteboardReason }

const nameOf = (path: EntryPath): string => (path.split('/').at(-1) ?? '').slice(0, -WHITEBOARD_EXTENSION.length)
const byteLength = (text: string): number => Buffer.byteLength(text, 'utf8')

/** Der Eintrag einer schon gespeicherten Datei, wie die Oberfläche ihn nennt; nur eine `.canvas` der Umgebung. */
function savedEntry(path: string): EntryPath | undefined {
  const entry = relativePath(path)
  return entry?.toLowerCase().endsWith(WHITEBOARD_EXTENSION) ? entry : undefined
}

export function createWhiteboardFiles({ files }: { files: Files }) {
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

  /** Die Whiteboards am Speicherort. Was keines ist oder sich nicht lesen lässt, fehlt; die übrigen bleiben. */
  async function list(environment: AbsolutePath): Promise<{ files: ListedWhiteboard[] } | Problem> {
    const folder = await whiteboardLocation(files, environment)
    const entries = await files.list(environment, folder)
    if ('reason' in entries) return entries.reason === 'missing' ? { files: [] } : entries
    const paths = entries
      .filter(({ name, kind }) => kind === 'file' && name.toLowerCase().endsWith(WHITEBOARD_EXTENSION))
      .flatMap(({ name }) => childEntry(folder, name) ?? [])
      .sort((a, b) => a.localeCompare(b))
      .slice(0, MAX_LISTED)
    const found: ListedWhiteboard[] = []
    for (let next = 0; next < paths.length; next += PARALLEL_READS) {
      const batch = await Promise.all(paths.slice(next, next + PARALLEL_READS).map((path) => read(environment, path)))
      for (const one of batch) {
        if (!('reason' in one)) found.push({ ...one.file, ...(one.read.page && { page: one.read.page }) })
      }
    }
    return { files: found }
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

  /** Legt eine Datei am Speicherort an, auch wenn der Ordner noch fehlt; `exists`, wenn dort schon etwas liegt. */
  async function create(
    environment: AbsolutePath,
    name: string,
    content: { board: Board; page: WhiteboardPage | undefined }
  ): Promise<WhiteboardFile | Problem> {
    if (!isWhiteboardName(name)) return { reason: 'invalid-name' }
    const folder = await whiteboardLocation(files, environment)
    const entry = childEntry(folder, `${name}${WHITEBOARD_EXTENSION}`)
    if (!entry) return { reason: 'invalid-name' }
    const made = await files.makeFolder(environment, folder, { parents: true })
    if (typeof made === 'object') return made
    return write(environment, entry, content, { expect: 'absent' })
  }

  async function createForPage(
    environment: AbsolutePath,
    page: WhiteboardPage,
    board: Board
  ): Promise<WhiteboardFile | Problem> {
    const name = nameFromTitle(page.title)
    for (let count = 1; count <= MAX_COUNT; count++) {
      const made = await create(environment, countedName(name, count), { board, page })
      if (!('reason' in made) || made.reason !== 'exists') return made
    }
    return { reason: 'exists' }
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
    const folder = relativePath(entry.split('/').slice(0, -1).join('/'))
    const made = folder && (await files.makeFolder(environment, folder, { parents: true }))
    if (typeof made === 'object') return made
    return write(environment, entry, { board, page }, { create: true })
  }

  /** Schreibt ein Whiteboard; scheitert es, bleibt jede Datei, wie sie war. */
  function save(environment: AbsolutePath, { board, target }: WhiteboardSave): Promise<WhiteboardFile | Problem> {
    switch (target.kind) {
      case 'new':
        return create(environment, target.name, { board, page: undefined })
      case 'page':
        return createForPage(environment, target.page, board)
      case 'file':
        return saveTo(environment, target, board)
    }
  }

  return { list, open, save }
}

export type WhiteboardFiles = ReturnType<typeof createWhiteboardFiles>
