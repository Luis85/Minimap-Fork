/**
 * Merkt sich gelesene Datensätze (remote-control/213). Dieselben liegen in jeder Arbeitskopie: Eine unveränderte Datei
 * wird nicht noch einmal gelesen, derselbe Inhalt nur einmal geparst.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { parseRecord, type RecordContent } from '../../shared/pull-request-record'
import type { EnvironmentFiles } from '../ports/environment-files'

export interface ReadRecord extends RecordContent {
  root: AbsolutePath
  path: EntryPath
  version: string
}
interface Listed {
  /** Der Name ohne `.md`; so heißt auch die Kennung darin. */
  id: string
  /** `undefined`: Er ließ sich nicht lesen. */
  record: ReadRecord | undefined
}
type Files = Pick<EnvironmentFiles, 'readText' | 'list'>
/** Ein gelesener Inhalt; ohne `content` ist es kein Datensatz. */
interface Content {
  version: string
  content: RecordContent | undefined
}
interface Known extends Content {
  stamp: string | undefined
}

export function recordMemory(files: Files) {
  /** Je Ordner und Datei, welcher Inhalt dort zuletzt stand. */
  const folders = new Map<AbsolutePath, Map<string, Known>>()
  const contents = new Map<string, Content>()

  async function contentOf(root: AbsolutePath, path: EntryPath): Promise<Content | undefined> {
    const read = await files.readText(root, path, { maxBytes: 1024 * 1024 })
    if ('reason' in read) return undefined
    const { version, text } = read
    const known = contents.get(version) ?? { version, content: parseRecord(text) }
    contents.set(version, known)
    return known
  }

  /** Vergisst Inhalte, die in keinem Ordner mehr stehen. */
  function tidy(): void {
    const used = new Set([...folders.values()].flatMap((folder) => [...folder.values()].map(({ version }) => version)))
    for (const version of contents.keys()) if (!used.has(version)) contents.delete(version)
  }

  /** Die Datensätze in `folder`, die `wanted` nimmt, oder warum sich der Ordner nicht lesen ließ. Jeder ist eine eigene Kopie. */
  async function read(root: AbsolutePath, folder: EntryPath, wanted: (id: string) => boolean = () => true) {
    const list = await files.list(root, folder, { stamps: true })
    if ('reason' in list) {
      folders.delete(root)
      return list
    }
    const before = folders.get(root)
    const now = new Map<string, Known>()
    const found: Listed[] = []
    for (const { name, kind, stamp } of list) {
      const id = name.slice(0, -'.md'.length)
      if (!name.endsWith('.md') || !wanted(id)) continue
      const path = childEntry(folder, name)
      if (kind !== 'file' || !path) {
        found.push({ id, record: undefined })
        continue
      }
      const last = before?.get(name)
      const known = last && stamp && last.stamp === stamp ? last : await contentOf(root, path)
      if (!known) {
        found.push({ id, record: undefined })
        continue
      }
      const { version, content } = known
      now.set(name, { stamp, version, content })
      const fits = content?.item.id === id
      found.push({ id, record: fits ? { ...structuredClone(content), root, path, version } : undefined })
    }
    folders.set(root, now)
    return found
  }

  return { read, tidy }
}
export type RecordMemory = ReturnType<typeof recordMemory>
