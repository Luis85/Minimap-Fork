/**
 * Die Einträge einer Umgebung lesen und schreiben (architecture/52): Jeder Aufruf
 * nimmt Umgebung und relativen Eintrag, löst ihn auf (`resolve.ts`), prüft,
 * dass er in der Umgebung liegt, und benutzt genau dieses Ziel. Fehler werden
 * hier zu Gründen (`FileReason`, `reasons.ts`); Codes und Meldungen des Systems bleiben hier.
 *
 * Jede Handlung greift durch eine Tür zu (`door.ts`): für den Besitzer ist sie offen, für jeden anderen fragt sie am
 * aufgelösten Ziel und hält es fest (agenten-zugriff/65). Kein Weg hier benutzt ein Ziel an der Tür vorbei.
 */
import { constants } from 'node:fs'
import { access, lstat, rm, stat as statOf } from 'node:fs/promises'
import { join } from 'node:path'
import type {
  BytesRefusal,
  EntryKind,
  EntryStat,
  FileBytes,
  FolderEntry,
  ReadTextResult,
  ReadLinesResult,
  Refused,
  TextOptions,
  WriteExpectation,
  Resolved,
  WriteTextResult
} from '../../ports/environment-files'
import { decodeText } from '../../../shared/text-shape'
import { contentRefusal, isClosed, namedPlace, outside, type Door, type DoorRefusal, type Opened } from './door'
import { linkSeen, withoutClosed, withoutClosedStamps } from './guarded-list'
import { makeFolders } from './make-folders'
import { probeAt } from './probe-move'
import { kindOf, readBytesAt, readDir, type ReadResult } from './read'
import { caught, reasonOf } from './reasons'
import { removeTree } from './remove-tree'
import { LINES_BYTES, readLinesAt } from './read-lines'
import { sha256OfBytes, sha256OfText } from '../node-hash'
import { resolve } from './resolve'
import { createExclusiveAt, locked, makeFolderAt, removeAt, removeEmptyFolderAt, writeUnlocked } from './write'

/** So groß darf ein Text ohne `maxBytes` sein. */
const TEXT_BYTES = 1_000_000

/** Der Grund zu einem Ergebnis von `resolve` ohne vorhandenen Eintrag. */
function notThere(found: Exclude<Resolved, { kind: 'entry' | 'link' }>): Refused<'missing' | 'outside' | 'failed'> {
  if (found.kind === 'absent') return { reason: 'missing' }
  return found.kind === 'outside' ? { reason: 'outside' } : { reason: found.reason }
}

/** Wo `entry` liegt: das aufgelöste Ziel, wenn es ihn gibt, sonst sein Pfad (`absent`); oder warum keines. */
type Place = { target: string; exists: boolean } | Refused<'missing' | 'outside' | 'failed'>

/** Wie `place`, aber `''` ist die Umgebung selbst: für Aufrufe, die nur nachsehen (`list`, `kind`, `stat`). */
async function placeOrRoot(door: Door, environment: string, entry: string): Promise<Place> {
  if (entry !== '') return place(door, environment, entry)
  const target = await caught(() => namedPlace(door, environment))
  return typeof target === 'string' ? { target, exists: true } : { reason: 'missing' }
}

async function place(door: Door, environment: string, entry: string): Promise<Place> {
  const found = await resolve(environment, entry)
  if (found.kind === 'entry') return { target: found.target, exists: true }
  // Was fehlt oder ins Leere zeigt, verrät auch das nur, wenn der Ort offen ist.
  if (found.kind !== 'outside' && (await isClosed(door, join(environment, entry)))) return outside
  if (found.kind === 'absent') return { target: found.path, exists: false }
  return found.kind === 'link' ? { reason: found.to } : notThere(found)
}

/** Wie `place`, wo Inhalt herausgeht oder sich ändert: Auch der genannte Name zählt, nicht nur das Ziel. */
async function contentPlace(door: Door, environment: string, entry: string): Promise<Place | DoorRefusal> {
  const refused = await contentRefusal(door, join(environment, entry))
  // Was außerhalb liegt oder fehlt, sagt `place` wie immer.
  return refused?.reason === 'credential-file' ? refused : place(door, environment, entry)
}

/** Der Grund zu einem Lesen ohne Bytes. */
function readRefusal(
  kind: Exclude<ReadResult['kind'], 'bytes'>
): Refused<'missing' | 'not-a-file' | 'too-large' | 'failed'> {
  switch (kind) {
    case 'missing':
      return { reason: 'missing' }
    case 'folder':
    case 'notFile':
      return { reason: 'not-a-file' }
    case 'tooLarge':
      return { reason: 'too-large' }
    case 'unreadable':
      return { reason: 'failed' }
  }
}

/** Liest durch die Tür; auch wenn schon sie scheitert, gibt es nur einen Grund. */
async function reading<T>(
  door: Door,
  target: string,
  step: (path: string, opened: Opened) => Promise<T>
): Promise<T | Refused<'missing' | 'failed'> | DoorRefusal> {
  try {
    return await door.read(target, step)
  } catch (error) {
    return { reason: reasonOf(error).reason === 'missing' ? 'missing' : 'failed' }
  }
}

/** Liest den Text an einem aufgelösten Ziel. */
async function readAt(target: string, maxBytes: number, opened: Opened): Promise<ReadTextResult> {
  const read = await readBytesAt(target, maxBytes, { opened })
  if (read.kind !== 'bytes') return readRefusal(read.kind)
  const text = decodeText(read.data)
  return text === undefined ? { reason: 'not-text' } : { text, version: sha256OfBytes(read.data) }
}

export async function readBytes(
  door: Door,
  environment: string,
  entry: string,
  limit: number,
  options: { mode?: 'whole' | 'start' } = {}
): Promise<FileBytes | BytesRefusal> {
  const found = await contentPlace(door, environment, entry)
  if ('reason' in found) return found
  if (!found.exists) return { reason: 'missing' }
  const read = await reading(door, found.target, (path, opened) =>
    readBytesAt(path, limit, { mode: options.mode, opened })
  )
  if ('reason' in read) return read
  if (read.kind !== 'bytes') return readRefusal(read.kind)
  // Vom Anfang gelesen ist es die ganze Datei nur, wenn vor der Grenze Schluss war.
  const whole = options.mode !== 'start' || read.data.length < limit
  return { data: read.data, size: read.size, version: whole ? sha256OfBytes(read.data) : undefined }
}

export async function readText(
  door: Door,
  environment: string,
  entry: string,
  options: TextOptions = {}
): Promise<ReadTextResult> {
  const found = await contentPlace(door, environment, entry)
  if ('reason' in found) return found
  if (!found.exists) return { reason: 'missing' }
  return reading(door, found.target, (path, opened) => readAt(path, options.maxBytes ?? TEXT_BYTES, opened))
}

export async function readLines(
  door: Door,
  environment: string,
  entry: string,
  range: { from: number; count: number },
  options: TextOptions = {}
): Promise<ReadLinesResult> {
  const found = await contentPlace(door, environment, entry)
  if ('reason' in found) return found
  if (!found.exists) return { reason: 'missing' }
  return reading(door, found.target, (path, opened) =>
    readLinesAt(path, range, options.maxBytes ?? LINES_BYTES, opened)
  )
}

/** Das Ergebnis eines Schreibens an `target`: die `version` von `text` oder der Grund. */
async function written(
  target: string,
  run: () => Promise<'saved' | 'changed' | 'exists'>,
  text: string
): Promise<WriteTextResult> {
  const result = await caught(run)
  // Unter Windows scheitert das Ersetzen eines Ordners mit `EPERM`, nicht mit `EISDIR`.
  if (typeof result === 'object' && result.reason === 'locked' && (await isFolder(target)))
    return { reason: 'not-a-file' }
  if (typeof result === 'object') return result as WriteTextResult
  return result === 'saved' ? { version: sha256OfText(text) } : { reason: result }
}

const isFolder = (path: string): Promise<boolean> =>
  lstat(path).then(
    (found) => found.isDirectory(),
    () => false
  )

const asTarget = (expect: WriteExpectation): 'absent' | 'any' | { sha256: string } =>
  typeof expect === 'string' ? expect : { sha256: expect.version }

export async function writeText(
  door: Door,
  environment: string,
  entry: string,
  text: string,
  expect: WriteExpectation
): Promise<WriteTextResult> {
  const found = await contentPlace(door, environment, entry)
  if ('reason' in found) return found
  const save = (path: string) => written(path, () => writeUnlocked(path, text, asTarget(expect)), text)
  // `too-large` und `not-text` gibt es beim Schreiben nicht.
  return locked(found.target, () =>
    caught(() => door.near(found.target, save, { writes: true }))
  ) as Promise<WriteTextResult>
}

export async function createExclusive(
  door: Door,
  environment: string,
  entry: string,
  data: string | Uint8Array,
  canPublish?: () => Promise<boolean>,
  mode?: 'atomic'
): Promise<{ version: string } | Refused> {
  const found = await contentPlace(door, environment, entry)
  if ('reason' in found) return found
  if (found.exists) return (await isClosed(door, found.target)) ? outside : { reason: 'exists' }
  const create = (path: string) => createExclusiveAt(path, data, canPublish, mode)
  const result = await caught(() => door.near(found.target, create, { writes: true }))
  if (typeof result === 'object') return result
  if (result !== 'created') return { reason: result }
  return { version: typeof data === 'string' ? sha256OfText(data) : sha256OfBytes(data) }
}

export async function makeFolder(
  door: Door,
  environment: string,
  entry: string,
  options: { parents?: boolean } = {}
): Promise<'created' | 'exists' | Refused> {
  if (options.parents) return caught(() => makeFolders(door, environment, entry))
  const found = await place(door, environment, entry)
  if ('reason' in found) return found
  if (found.exists) return (await isClosed(door, found.target)) ? outside : 'exists'
  return caught(() => door.near(found.target, (path) => makeFolderAt(path, false), FOLDER))
}

/** Der Eintrag, wie er dasteht: Einem Verweis am Ende folgt es nicht. */
async function itself(
  door: Door,
  environment: string,
  entry: string
): Promise<Extract<Resolved, { kind: 'entry' | 'link' }> | Refused<'missing' | 'outside' | 'failed'>> {
  const found = await resolve(environment, entry)
  if (found.kind === 'entry' || found.kind === 'link') return found
  return (await isClosed(door, join(environment, entry), ENTRY_ONLY)) ? outside : notThere(found)
}

/** Ein Verweis am Ende zählt, wo er liegt. */
const ENTRY_ONLY = { follow: false } as const
/** Die Handlung trifft den Eintrag und alles darin. */
const WHOLE_ENTRY = { tree: true, writes: true } as const

/** Die Liste der Zugangsdaten nennt Dateien, nie Ordner. */
const FOLDER = { writes: true, content: false } as const

/** Löscht den Ordner `target` mit allem darin; `rm` folgt Verweisen darin nicht, es löscht nur sie selbst. */
const clearing = (door: Door, target: string) =>
  door.closed ? () => removeTree(door, target) : (path: string) => rm(path, { recursive: true })

export async function remove(
  door: Door,
  environment: string,
  entry: string,
  options: { recursive?: boolean; expect?: { version: string } } = {}
): Promise<'removed' | Refused> {
  const found = await itself(door, environment, entry)
  if ('reason' in found) return found
  // Der Eintrag selbst, bei einem Verweis der Verweis.
  const { path: target } = found
  const expected = options.expect && { sha256: options.expect.version }
  const clear = options.recursive ? clearing(door, target) : undefined
  const run = () => door.near(target, (path) => removeAt(path, expected, clear), WHOLE_ENTRY)
  const result = await caught(() => (expected ? locked(target, run) : run()))
  return typeof result === 'string' && result !== 'removed' ? { reason: result } : result
}

export async function removeEmptyFolder(door: Door, environment: string, entry: string): Promise<'removed' | Refused> {
  const found = await itself(door, environment, entry)
  if ('reason' in found) return found
  // Ein Verweis ist kein Ordner der Umgebung: Ihn löscht nur `remove`.
  if (found.kind === 'link') return (await isClosed(door, found.path, ENTRY_ONLY)) ? outside : { reason: 'not-a-file' }
  const result = await caught(() => door.near(found.path, removeEmptyFolderAt, { ...WHOLE_ENTRY, content: false }))
  return typeof result === 'string' && result !== 'removed' ? { reason: result } : result
}

export async function probeMove(
  door: Door,
  environment: string,
  entry: string
): Promise<'movable' | (Refused & { leftAs?: string })> {
  const found = await itself(door, environment, entry)
  return 'reason' in found ? found : caught(() => door.near(found.path, probeAt, WHOLE_ENTRY))
}

export async function list(
  door: Door,
  environment: string,
  folder: string,
  options: { links?: boolean; stamps?: boolean } = {}
): Promise<FolderEntry[] | Refused> {
  const found = await placeOrRoot(door, environment, folder)
  if ('reason' in found) return found
  if (!found.exists) return { reason: 'missing' }
  const link = options.links ? linkSeen(door, environment) : undefined
  const named = join(environment, folder)
  return caught(() =>
    door.look(found.target, async (path) => {
      const listed = await readDir(path, { link, stamps: options.stamps })
      return withoutClosedStamps(
        door,
        { folder: path, named: named === found.target ? undefined : named },
        await withoutClosed(door, path, listed)
      )
    })
  )
}

export async function kind(
  door: Door,
  environment: string,
  entry: string,
  options: { follow?: boolean } = {}
): Promise<EntryKind | Refused> {
  if (entry !== '' && options.follow === false) {
    const found = await itself(door, environment, entry)
    if ('reason' in found) return found
    return caught(() => door.near(found.path, async (path) => kindOf(await lstat(path))))
  }
  const found = await placeOrRoot(door, environment, entry)
  if ('reason' in found) return found
  if (!found.exists) return { reason: 'missing' }
  return caught(() => door.look(found.target, async (path) => kindOf(await statOf(path))))
}

export async function stat(door: Door, environment: string, entry: string): Promise<EntryStat | Refused> {
  const found = await placeOrRoot(door, environment, entry)
  if ('reason' in found) return found
  if (!found.exists) return { reason: 'missing' }
  return caught(() => door.look(found.target, statAt))
}

async function statAt(path: string): Promise<EntryStat> {
  const info = await statOf(path, { bigint: true })
  const { dev, ino, mode, size, mtimeNs, ctimeNs } = info
  // `rename` beim Schreiben fragt nur nach den Rechten des Ordners; die Datei selbst zählt hier.
  const writable = await access(path, constants.W_OK).then(
    () => true,
    () => false
  )
  return {
    // `stat` folgt dem Verweis: Ein Verweis ist es hier nie.
    kind: kindOf(info) as EntryStat['kind'],
    identity: `${dev}:${ino}`,
    modifiedAt: Number(mtimeNs / 1_000_000n),
    stamp: [dev, ino, mode, size, mtimeNs, ctimeNs].join(':'),
    executable: (mode & 0o111n) !== 0n,
    writable
  }
}
