/**
 * Der Port `EnvironmentFiles`, wie ein anderer als der Besitzer ihn sieht (agenten-zugriff/65): Vor jedem Aufruf steht
 * die Frage nach dem Datenordner. Ein gesperrter Pfad ist `outside`, gleich ob es dort etwas gibt; eine Liste nennt den
 * Datenordner nicht, und ein Verweis hinein sieht aus wie einer nach außen.
 */
import { join } from 'node:path'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { ClosedOptions, DataFolder, PathCaller } from '../ports/data-folder'
import type { EnvironmentFiles, FolderEntry, Resolved, UpdateChange, UpdateOptions } from '../ports/environment-files'

const outside = { reason: 'outside' } as const

/** Die Handlung trifft den Eintrag selbst, bei einem Verweis den Verweis, und alles darin. */
const WHOLE_ENTRY: ClosedOptions = { follow: false, tree: true }

function guards(files: EnvironmentFiles, rule: DataFolder, caller: PathCaller): EnvironmentFiles {
  const closed = (environment: AbsolutePath, entry: string, options?: ClosedOptions): Promise<boolean> =>
    rule.closed(join(environment, entry), caller, options)

  /** Ein Verweis in den Datenordner: immer gleich, damit er nicht verrät, was dort liegt. */
  async function shown(environment: AbsolutePath, folder: string, entry: FolderEntry, links: boolean) {
    const at = join(folder, entry.name)
    if (entry.kind === 'folder') return (await closed(environment, at)) ? undefined : entry
    if (entry.kind !== 'link' || !links || !(await closed(environment, at))) return entry
    return { ...entry, link: { kind: 'file', where: 'outside' } } satisfies FolderEntry
  }

  async function resolve(environment: AbsolutePath, entry: unknown): Promise<Resolved> {
    if (typeof entry !== 'string') return files.resolve(environment, entry)
    if (await closed(environment, entry, { follow: false })) return outsidePlace
    const found = await files.resolve(environment, entry)
    if (found.kind !== 'entry' && found.kind !== 'link') return found
    return (await closed(environment, entry)) ? { kind: 'link', path: found.path, to: 'outside' } : found
  }

  /**
   * Dieselbe Frage noch einmal, kurz bevor der Port schreibt: Tauscht jemand nach der ersten einen Verweis aus, hat der
   * Port schon das neue Ziel aufgelöst. `swapped`: ob es jetzt zu ist.
   */
  function again(environment: AbsolutePath, entry: EntryPath) {
    let found = false
    const unlessSwapped = async () => {
      found = await closed(environment, entry)
      return !found
    }
    return { swapped: () => found, unlessSwapped }
  }

  return {
    ...files,
    resolve,
    async childNames(environment, folder, children) {
      if (!files.childNames || (await closed(environment, folder))) return outside
      const hidden = await Promise.all(children.map((name) => closed(environment, join(folder, name))))
      return files.childNames(
        environment,
        folder,
        children.filter((_name, index) => !hidden[index])
      )
    },
    readText: async (environment, entry, options) =>
      (await closed(environment, entry)) ? outside : files.readText(environment, entry, options),
    readLines: async (environment, entry, range, options) =>
      (await closed(environment, entry)) ? outside : files.readLines(environment, entry, range, options),
    readBytes: async (environment, entry, limit, options) =>
      (await closed(environment, entry)) ? outside : files.readBytes(environment, entry, limit, options),
    writeText: async (environment, entry, text, expect) =>
      (await closed(environment, entry)) ? outside : files.writeText(environment, entry, text, expect),
    async update(environment: AbsolutePath, entry: EntryPath, change: UpdateChange<never>, options?: UpdateOptions) {
      if (await closed(environment, entry)) return outside
      const { swapped, unlessSwapped } = again(environment, entry)
      const checked: UpdateChange = async (text, version) => {
        const next = await change(text as never, version as never)
        return next === undefined || (await unlessSwapped()) ? next : undefined
      }
      const result = await files.update(environment, entry, checked, options ?? {})
      return swapped() ? outside : result
    },
    async createExclusive(environment, entry, data, canPublish, mode) {
      if (await closed(environment, entry)) return outside
      const { swapped, unlessSwapped } = again(environment, entry)
      const allowed = async () => (!canPublish || (await canPublish())) && (await unlessSwapped())
      const result = await files.createExclusive(environment, entry, data, allowed, mode)
      return swapped() ? outside : result
    },
    makeFolder: async (environment, entry, options) =>
      (await closed(environment, entry)) ? outside : files.makeFolder(environment, entry, options),
    remove: async (environment, entry, options) =>
      (await closed(environment, entry, WHOLE_ENTRY)) ? outside : files.remove(environment, entry, options),
    removeEmptyFolder: async (environment, entry) =>
      (await closed(environment, entry, WHOLE_ENTRY)) ? outside : files.removeEmptyFolder(environment, entry),
    probeMove: async (environment, entry) =>
      (await closed(environment, entry, WHOLE_ENTRY)) ? outside : files.probeMove(environment, entry),
    async list(environment, folder, options) {
      if (await closed(environment, folder)) return outside
      const listed = await files.list(environment, folder, options)
      if ('reason' in listed) return listed
      // Nur wo der Datenordner darunter liegt, kann ein Ordner der Liste er selbst sein.
      const above = await closed(environment, folder, { tree: true })
      const links = options?.links === true
      const candidates = above || links ? listed : []
      if (!candidates.length) return listed
      const found = await Promise.all(
        listed.map((entry) => (entry.kind === 'folder' && !above ? entry : shown(environment, folder, entry, links)))
      )
      return found.filter((entry) => entry !== undefined)
    },
    kind: async (environment, entry, options) =>
      (await closed(environment, entry, { follow: options?.follow ?? true }))
        ? outside
        : files.kind(environment, entry, options),
    stat: async (environment, entry) => ((await closed(environment, entry)) ? outside : files.stat(environment, entry)),
    checkReference: async (environment, path) =>
      (await closed(environment, path)) ? undefined : files.checkReference(environment, path),
    readTextAt: async (target, maxBytes, options) =>
      (await rule.closed(target, caller)) ? undefined : files.readTextAt(target, maxBytes, options),
    folderAt: async (path) => !(await rule.closed(path, caller)) && files.folderAt(path)
  }
}

const outsidePlace = { kind: 'outside' } as const

/** Die Sicht auf `files`; Methoden, die `files` nicht hat, hat auch sie nicht. */
export function viewOf<F extends object>(files: F, rule: DataFolder, caller: PathCaller): F {
  // Ein Aufrufer kann nur einen Teil des Ports haben (`Pick`); übernommen wird nur, was es dort gibt.
  const all = guards(files as unknown as EnvironmentFiles, rule, caller)
  return Object.fromEntries(Object.entries(all).filter(([name]) => name in files)) as F
}
