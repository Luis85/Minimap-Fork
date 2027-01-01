/**
 * Merkt sich gelesene Akten (remote-control/213). Dieselben liegen in jeder Arbeitskopie: Eine unveränderte Datei wird
 * nicht noch einmal gelesen, derselbe Inhalt nur einmal geparst. Mit `watched` sieht `held` in einen Ordner, in dem sich
 * nichts getan hat, gar nicht erst hinein (performance/18).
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
import type { FolderStand, RecordFolders } from './record-folders'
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

/** Die Akten eines Ordners, wie sie beim Stand `stand` darin standen. */
interface Held {
  copies: readonly (ReadRecord | UnreadCopy)[]
  stand: FolderStand
  at: number
}

/** Geht eine Meldung des Wächters verloren, stimmt der Stand spätestens nach dieser Zeit wieder. */
const HELD_MS = 60_000

const sameCopies = (one: Held['copies'], other: Held['copies']): boolean =>
  one.length === other.length &&
  one.every(({ path, version }, i) => path === other[i]?.path && version === other[i]?.version)

/** Was ohne Lesen feststeht: Es ist keine Datei, oder sie ist unverändert. */
function atOnce(kind: string, stamp: string | undefined, last: Stamped | undefined) {
  if (kind !== 'file') return { reason: 'not-a-file' as const }
  return stamp && last?.stamp === stamp ? last.known : undefined
}

/**
 * Was von den Akten, die `wanted` nicht nimmt, gemerkt bleibt: Wer nur einen Teil will, vergisst den Rest nicht
 * (remote-control/538). Ohne den alten Stempel, etwa weil sie sich änderte oder jetzt zu ist, bleibt keine.
 */
function passedOver(
  list: readonly { name: string; stamp?: string | undefined }[],
  before: ReadonlyMap<string, Stamped> | undefined,
  wanted: (id: string) => boolean
): Map<string, Stamped> {
  const kept = new Map<string, Stamped>()
  for (const { name, stamp } of list) {
    const last = before?.get(name)
    if (last && stamp && last.stamp === stamp && !wanted(name.slice(0, -'.md'.length))) kept.set(name, last)
  }
  return kept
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

export function recordMemory(files: Files, watched?: RecordFolders, now: () => number = () => performance.now()) {
  const seen = agentView(files)
  const inTurn = createSerially()
  /** Je Ordner und Datei, welcher Inhalt dort zuletzt stand. */
  const folders = new Map<AbsolutePath, Map<string, Stamped>>()
  /** Je Name und Fassung, was darin steht: Der Name entscheidet mit, ob es diese Akte ist. */
  const contents = new Map<string, Known>()
  /** Je Ordner, was zuletzt darin stand. */
  const whole = new Map<AbsolutePath, Held>()
  /** Je Umgebung die Ordner, die Git zuletzt nannte. */
  const listed = new Map<AbsolutePath, ReadonlySet<AbsolutePath>>()
  /** Die Liste der Zugangsdaten, mit der alles hier gelesen wurde. */
  let credentials: object | undefined
  /** Zählt, wie oft alles verfiel: Was davor zu lesen begann, merkt sich danach niemand mehr. */
  let epoch = 0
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

  /**
   * Vergisst Inhalte, die in keinem Ordner mehr stehen, und mit `root` die Ordner, die für diese Umgebung zuletzt noch
   * dabei waren und jetzt in `trees` fehlen, etwa nach dem Entfernen eines Worktrees (remote-control/538).
   */
  function tidy(root?: AbsolutePath, trees: Iterable<AbsolutePath> = []): void {
    if (root) {
      const now = new Set([root, ...trees])
      const gone = [...(listed.get(root) ?? [])].filter((folder) => !now.has(folder))
      listed.set(root, now)
      for (const folder of gone) {
        folders.delete(folder)
        whole.delete(folder)
        watched?.unfollow(folder)
      }
    }
    const used = new Set(
      [...folders.values()].flatMap((folder) => [...folder].map(([name, one]) => keyOf(name, one.known)))
    )
    for (const key of contents.keys()) if (!used.has(key)) contents.delete(key)
  }

  function copyOf({ version, record, unread }: Known, root: AbsolutePath, path: EntryPath) {
    if (!record) return unread && { ...unread, root, path }
    const { damage, item, ...rest } = record
    return {
      ...rest,
      ...(damage && { damage }),
      item: damage ? { ...item, damage: { ...damage, file: path } } : item,
      ...{ root, path, version }
    }
  }

  /** Nennt die Liste der Zugangsdaten jetzt anderes, gilt nichts Gelesenes weiter: Eine Akte kann dazugekommen sein. */
  function checkCredentials(): void {
    const latest = files.dataFolder?.credentialsNow()
    if (latest === credentials) return
    credentials = latest
    folders.clear()
    contents.clear()
    forget()
  }

  /**
   * Die Akten in `folder`, die `wanted` nimmt, auch die beschädigten, oder warum sich der Ordner nicht lesen ließ. Was
   * keine Akte ist, fehlt. Sie gehören dem Gedächtnis: Wer etwas daran ändert, nimmt eine Kopie. Liest schon jemand diese
   * Arbeitskopie, wartet der Nächste: Er listet selbst auf und liest nur, was sich seither geändert hat.
   */
  const read = (root: AbsolutePath, folder: EntryPath, wanted: (id: string) => boolean = () => true) =>
    inTurn(root, () => readFolder(root, folder, wanted))

  /** Wie `read` für den ganzen Ordner, ohne nachzusehen, solange sein Wächter nichts gemeldet hat. */
  const held = (root: AbsolutePath, folder: EntryPath) =>
    inTurn(root, async () => {
      checkCredentials()
      const stand = watched?.standOf(root)
      const last = whole.get(root)
      if (stand && last?.stand === stand && now() - last.at < HELD_MS) return last.copies
      const [at, began] = [now(), epoch]
      const copies = await readFolder(root, folder, () => true)
      // Einen Ordner, den es nicht gibt, beobachtet niemand: Der Wächter sähe dauernd nach, ob er entsteht.
      if ('reason' in copies) {
        whole.delete(root)
        watched?.unfollow(root)
      } else {
        if (began === epoch) whole.set(root, { copies, stand, at })
        // Es tat sich etwas, und niemand meldete es: Der Wächter hängt wohl an einem umbenannten Ordner.
        if (stand && last?.stand === stand && stand === watched?.standOf(root) && !sameCopies(last.copies, copies))
          watched?.unfollow(root)
        watched?.follow(root, folder)
      }
      return copies
    })

  /** Die App schrieb selbst, und die Meldung des Wächters steht noch aus. */
  function forget(): void {
    epoch++
    whole.clear()
  }

  async function readFolder(
    root: AbsolutePath,
    folder: EntryPath,
    wanted: (id: string) => boolean
  ): Promise<readonly (ReadRecord | UnreadCopy)[] | { reason: FileReason }> {
    checkCredentials()
    const began = epoch
    const list = await seen.list(root, folder, { stamps: true })
    if ('reason' in list) {
      folders.delete(root)
      return { reason: list.reason }
    }
    const before = folders.get(root)
    const now = passedOver(list, before, wanted)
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
    if (began === epoch) folders.set(root, now)
    return found.filter((copy) => copy !== undefined)
  }

  return { read, held: { read: held, tidy }, tidy, forget }
}
export type RecordMemory = Pick<ReturnType<typeof recordMemory>, 'tidy'> & {
  read: ReturnType<typeof recordMemory>['held']['read']
}
