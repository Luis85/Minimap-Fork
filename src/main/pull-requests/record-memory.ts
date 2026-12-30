/**
 * Merkt sich gelesene Akten (remote-control/213). Dieselben liegen in jeder Arbeitskopie: Eine unveränderte Datei wird
 * nicht noch einmal gelesen, derselbe Inhalt nur einmal geparst.
 *
 * Ein Datensatz geht auch in Prompts, darum liegt Minimaps Datenordner für ihn außerhalb (agenten-zugriff/65); ein Name,
 * den Minimap nicht öffnet, und ein Ordner sind kein Weg an der Liste vorbei.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { FileReason } from '../../shared/file-problem'
import { parseRecord, type RecordContent } from '../../shared/pull-request-record'
import { createSerially } from '../../shared/util/serially'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import { unreadFile, unreadRecord, type Unread } from './unread'

export interface ReadRecord extends RecordContent {
  root: AbsolutePath
  path: EntryPath
  version: string
}
/** Eine Kopie, die sich nicht als Datensatz lesen ließ; `path` fehlt zu einem Namen, den Minimap nicht öffnet. */
export interface UnreadCopy extends Unread {
  root: AbsolutePath
  path: EntryPath | undefined
  version?: undefined
}
type Files = Pick<EnvironmentFiles, 'readText' | 'list' | 'dataFolder' | 'guarded'>
/** Was ein Inhalt unter einem Namen ist: ein Datensatz, eine beschädigte Akte oder nichts davon. */
interface Known {
  version: string
  record: RecordContent | undefined
  unread: Unread | undefined
}
interface Stamped {
  stamp: string | undefined
  known: Known
}

/** Was ohne Lesen feststeht: Es ist keine Datei, oder sie ist unverändert. */
function atOnce(kind: string, stamp: string | undefined, last: Stamped | undefined) {
  if (kind !== 'file') return { reason: 'not-a-file' as const }
  return stamp && last?.stamp === stamp ? last.known : undefined
}

/** Eine Akte, die sich nicht lesen ließ; nichts, wenn die Datei keine sein muss. */
function unreadCopy(
  reason: FileReason,
  place: { id: string; file: string },
  root: AbsolutePath,
  path: EntryPath | undefined
): UnreadCopy | undefined {
  const unread = unreadFile(reason, place)
  return unread && { ...unread, root, path }
}

export function recordMemory(files: Files) {
  const seen = agentView(files)
  const inTurn = createSerially()
  /** Je Ordner und Datei, welcher Inhalt dort zuletzt stand. */
  const folders = new Map<AbsolutePath, Map<string, Stamped>>()
  /** Je Name und Fassung, was darin steht: Der Name entscheidet mit, ob es diese Akte ist. */
  const contents = new Map<string, Known>()
  const keyOf = (name: string, { version }: Pick<Known, 'version'>) => `${version}\0${name}`

  async function knownAt(root: AbsolutePath, path: EntryPath, name: string): Promise<Known | { reason: FileReason }> {
    const read = await seen.readText(root, path, { maxBytes: 1024 * 1024 })
    if ('reason' in read) return { reason: read.reason }
    const before = contents.get(keyOf(name, read))
    if (before) return before
    const id = name.slice(0, -'.md'.length)
    const content = parseRecord(read.text)
    const record = content?.item.id === id ? content : undefined
    const known: Known = {
      version: read.version,
      record,
      unread: record ? undefined : unreadRecord(read.text, { id, file: path })
    }
    contents.set(keyOf(name, read), known)
    return known
  }

  /** Vergisst Inhalte, die in keinem Ordner mehr stehen. */
  function tidy(): void {
    const used = new Set(
      [...folders.values()].flatMap((folder) => [...folder].map(([name, one]) => keyOf(name, one.known)))
    )
    for (const key of contents.keys()) if (!used.has(key)) contents.delete(key)
  }

  /** Eine eigene Kopie: Wer sie bekommt, trägt Ordner und Sperren darin ein. */
  function copyOf({ version, record, unread }: Known, root: AbsolutePath, path: EntryPath) {
    if (!record) return unread && { ...structuredClone(unread), root, path }
    const { damage, item, ...rest } = structuredClone(record)
    return {
      ...rest,
      ...(damage && { damage }),
      item: damage ? { ...item, damage: { ...damage, file: path } } : item,
      ...{ root, path, version }
    }
  }

  /**
   * Die Akten in `folder`, die `wanted` nimmt, auch die beschädigten, oder warum sich der Ordner nicht lesen ließ. Was
   * keine Akte ist, fehlt. Liest schon jemand diese Arbeitskopie, wartet der Nächste: Er listet selbst auf und liest nur,
   * was sich seither geändert hat.
   */
  const read = (root: AbsolutePath, folder: EntryPath, wanted: (id: string) => boolean = () => true) =>
    inTurn(root, () => readFolder(root, folder, wanted))

  async function readFolder(
    root: AbsolutePath,
    folder: EntryPath,
    wanted: (id: string) => boolean
  ): Promise<(ReadRecord | UnreadCopy)[] | { reason: FileReason }> {
    const list = await seen.list(root, folder, { stamps: true })
    if ('reason' in list) {
      folders.delete(root)
      return { reason: list.reason }
    }
    const before = folders.get(root)
    const now = new Map<string, Stamped>()
    const found: (ReadRecord | UnreadCopy | undefined)[] = []
    for (const { name, kind, stamp } of list) {
      const id = name.slice(0, -'.md'.length)
      if (!name.endsWith('.md') || !wanted(id)) continue
      const path = childEntry(folder, name)
      if (!path) {
        found.push(unreadCopy('failed', { id, file: `${folder}/${name}` }, root, path))
        continue
      }
      const known = atOnce(kind, stamp, before?.get(name)) ?? (await knownAt(root, path, name))
      if ('reason' in known) found.push(unreadCopy(known.reason, { id, file: path }, root, path))
      else {
        now.set(name, { stamp, known })
        found.push(copyOf(known, root, path))
      }
    }
    folders.set(root, now)
    return found.filter((copy) => copy !== undefined)
  }

  return { read, tidy }
}
export type RecordMemory = ReturnType<typeof recordMemory>
