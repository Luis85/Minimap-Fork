/**
 * Der Ordner `.minimap/azure-devops/backlog/` (azure-devops/03). Geschrieben wird nur über den Stand, der vorher gelesen
 * wurde, und nur über Dateien, die ein Abruf angelegt hat und die seither niemand geändert hat. Entfernt wird hier nichts.
 */
import { sameConnection, type AzureConnection } from '../../shared/azure-devops/connection'
import type { KeptFile } from '../../shared/azure-devops/backlog'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { EnvironmentFiles } from '../ports/environment-files'
import { readBacklogFile, sameText, type BacklogFile } from './backlog-file'

const FOLDER = childEntry(ROOT_ENTRY, '.minimap', 'azure-devops', 'backlog')

type FileName = `${number}.md`
const nameOf = (id: number): FileName => `${id}.md`
/** Beschreibungen können groß sein; darüber gilt eine Datei als nicht zuzuordnen. */
const FILE_BYTES = 16_000_000

export type BacklogFiles = Pick<EnvironmentFiles, 'readText' | 'update' | 'makeFolder' | 'list' | 'hash'>

/** Was an einer Datei zu tun ist: schreiben über den Stand `version` (ohne: anlegen), oder warum nicht. */
export interface FilePlan {
  file: FileName
  write?: { text: string; version: string | undefined }
  kept?: KeptFile['why']
}

/** Eine gelesene Datei; `file` fehlt, wenn sie nicht zuzuordnen ist. */
interface Known {
  stamp: string | undefined
  file: BacklogFile | undefined
}

export function createBacklogFolder(files: BacklogFiles) {
  const sha256 = files.hash.sha256OfText
  /** Je Ordner die zuletzt gelesenen Dateien mit ihrem Stempel: Die Seite liest den Stand oft. */
  const cache = new Map<AbsolutePath, Map<FileName, Known>>()

  const entry = (file: FileName): EntryPath => childEntry(FOLDER, file)

  async function plan(
    root: AbsolutePath,
    connection: AzureConnection,
    id: number,
    text: string
  ): Promise<FilePlan | undefined> {
    const file = nameOf(id)
    const read = await files.readText(root, entry(file), { maxBytes: FILE_BYTES })
    if ('reason' in read) {
      return read.reason === 'missing' ? { file, write: { text, version: undefined } } : { file, kept: 'foreign' }
    }
    const own = readBacklogFile(read.text, sha256)
    if (!own || own.id !== id || !sameConnection(connection, own.connection)) return { file, kept: 'foreign' }
    if (own.edited) return { file, kept: 'edited' }
    return sameText(read.text, text) ? undefined : { file, write: { text, version: read.version } }
  }

  async function write(
    root: AbsolutePath,
    file: FileName,
    { text, version }: NonNullable<FilePlan['write']>
  ): Promise<KeptFile['why'] | undefined> {
    const expect = version === undefined ? 'absent' : { version }
    const written = await files.update(root, entry(file), () => text, { expect, maxBytes: FILE_BYTES })
    if (!('reason' in written)) return undefined
    return ['changed', 'exists', 'missing'].includes(written.reason) ? 'changed' : 'not-written'
  }

  async function readFile(root: AbsolutePath, name: FileName): Promise<BacklogFile | undefined> {
    const read = await files.readText(root, entry(name), { maxBytes: FILE_BYTES })
    const file = 'reason' in read ? undefined : readBacklogFile(read.text, sha256)
    return file && nameOf(file.id) === name ? file : undefined
  }

  return {
    /** `undefined`: Die Datei steht schon so da. */
    plan,
    /** `undefined`: geschrieben. */
    write,
    /** `false`: Es gibt den Ordner nicht, und er ließ sich nicht anlegen. */
    async make(root: AbsolutePath): Promise<boolean> {
      const made = await files.makeFolder(root, FOLDER, { parents: true })
      return made === 'created' || made === 'exists'
    },
    /** Die Dateien dieser Verbindung. */
    async all(root: AbsolutePath, connection: AzureConnection): Promise<BacklogFile[]> {
      const entries = await files.list(root, FOLDER, { stamps: true })
      const before = cache.get(root)
      const now = new Map<FileName, Known>()
      for (const { name, kind, stamp } of Array.isArray(entries) ? entries : []) {
        const own = nameOf(Number.parseInt(name, 10))
        if (kind !== 'file' || name !== own) continue
        const known = before?.get(own)
        const unchanged = stamp !== undefined && known?.stamp === stamp
        now.set(own, unchanged ? known : { stamp, file: await readFile(root, own) })
      }
      cache.set(root, now)
      return Array.from(now.values()).flatMap(({ file }) =>
        file && sameConnection(connection, file.connection) ? file : []
      )
    }
  }
}
