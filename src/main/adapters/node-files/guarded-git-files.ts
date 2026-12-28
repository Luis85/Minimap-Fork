/**
 * Was die Git-Dateien für jemanden tun, dem nicht jeder Ort offen steht (agenten-zugriff/65, M2-68): Dateien in einen
 * Worktree kopieren und seine neuen Dateien lesen. Quelle und Ziel gehen durch die Tür (`door.ts`). Kopiert wird aus dem
 * geprüften Griff in eine neue Datei, nie über einen Pfad, den inzwischen jemand getauscht haben kann.
 */
import { randomBytes } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, open, realpath, rename, rm, type FileHandle } from 'node:fs/promises'
import { basename, dirname, join, relative, sep } from 'node:path'
import type { ClosedAt } from '../../ports/data-folder'
import type { FileCopy, PlainCopy, PreparationFiles, WorktreeFiles } from '../../ports/git-files'
import type { Refused } from '../../ports/environment-files'
import { guardedDoor, outside, type Door, type Opened } from './door'
import { makeFolders } from './make-folders'
import { openNoFollow } from './no-follow'
import { inside } from './resolve'
import { textSeenAt } from './seen-places'
import { codeOf } from './write'

const COPY_BYTES = 256 * 1024

async function pour(from: FileHandle, to: FileHandle): Promise<void> {
  const buffer = new Uint8Array(COPY_BYTES)
  for (let at = 0; ;) {
    const { bytesRead } = await from.read(buffer, 0, buffer.length, at)
    if (!bytesRead) return
    await to.writeFile(buffer.subarray(0, bytesRead))
    at += bytesRead
  }
}

/** Legt `path` neu an, mit Inhalt und Rechten von `from`; bei einem Fehler bleibt nichts liegen. */
async function create(path: string, from: FileHandle, mode: number): Promise<void> {
  const to = await open(path, 'wx', mode)
  try {
    await pour(from, to)
    await to.chmod(mode)
  } catch (error) {
    await rm(path, { force: true })
    throw error
  } finally {
    await to.close()
  }
}

type Copied = 'copied' | 'no-file' | Refused

/**
 * Kopiert `from` in den Baum `root`; `replace`: über eine vorhandene Datei. Fehler des Systems gehen weiter. Ohne
 * `replace` (`.worktreeinclude`) kommt auch eine `.env` mit: Der Nutzer nennt sie dort selbst, sie behält ihren Namen
 * und bleibt darum im Worktree ebenso zu (agenten-zugriff/73).
 */
async function copy(door: Door, from: string, to: string, root: string, replace: boolean): Promise<Copied> {
  const tree = await realpath(root)
  const entry = relative(root, dirname(to)).split(sep).join('/')
  const source = join(await realpath(dirname(from)), basename(from))
  async function write(path: string, opened: Opened): Promise<Copied> {
    if (!(await lstat(path)).isFile()) return 'no-file'
    const file = await openNoFollow(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0))
    try {
      await opened(file)
      const found = await file.stat()
      if (!found.isFile()) return 'no-file'
      const made = entry === '' ? 'exists' : await makeFolders(door, tree, entry)
      if (typeof made === 'object' && made.reason !== 'exists') return made
      // Neu aufgelöst: Seit `makeFolders` kann dort ein Verweis liegen, der aus dem Baum hinausführt (M2-84).
      const folder = await realpath(dirname(to))
      if (!inside(tree, folder)) return outside
      const target = join(folder, basename(to))
      return await door.near(target, (place) => put(place, file, found.mode & 0o777, replace), {
        writes: true,
        content: replace
      })
    } finally {
      await file.close().catch(() => undefined)
    }
  }
  return door.read(source, write, { content: replace })
}

async function put(place: string, from: FileHandle, mode: number, replace: boolean): Promise<Copied> {
  if (!replace) {
    await create(place, from, mode)
    return 'copied'
  }
  // Eine Verknüpfung am Ziel führte früher hinaus; ersetzt wird sie nicht.
  if (await isLink(place)) return { reason: 'outside' }
  const temp = join(dirname(place), `.${basename(place)}.minimap-${randomBytes(6).toString('hex')}.tmp`)
  await create(temp, from, mode)
  try {
    await rename(temp, place)
    return 'copied'
  } catch (error) {
    await rm(temp, { force: true })
    throw error
  }
}

const isLink = (path: string): Promise<boolean> =>
  lstat(path).then(
    (found) => found.isSymbolicLink(),
    () => false
  )

type GuardedGitFiles = Pick<WorktreeFiles & PreparationFiles, 'copyFile' | 'copyPlainFile' | 'readConfig'> & {
  door: Door
}

/** `configLimit`: Größer ist keine Datei, die die Vorbereitung steuert. */
export function guardedGitFiles(closed: ClosedAt, configLimit: number): GuardedGitFiles {
  const door = guardedDoor(closed)
  /** Die Datei zählt ab dem Worktree und, liegt sie dort unter demselben Pfad, ab dem Ordner, aus dem sie kommt. */
  function doorFor(from: string, to: string, root: string): Door {
    const entry = join(sep, relative(root, to))
    return from.endsWith(entry) ? door.within(root).within(from.slice(0, -entry.length)) : door.within(root)
  }
  return {
    door,
    readConfig: (file) => textSeenAt(door, file, configLimit, { follow: true }),
    async copyFile(from, to, root): Promise<FileCopy> {
      try {
        const done = await copy(doorFor(from, to, root), from, to, root, true)
        if (typeof done === 'object') return done.reason === 'outside' ? 'outside' : 'failed'
        return done === 'copied' ? done : 'failed'
      } catch {
        return 'failed'
      }
    },
    async copyPlainFile(from, to, root = dirname(to)): Promise<PlainCopy> {
      try {
        const done = await copy(doorFor(from, to, root), from, to, root, false)
        return done === 'copied' ? done : 'skipped'
      } catch (error) {
        // Eine Quelle, die es nicht mehr gibt, nennt auch niemand: Ihr Name kann aus einem getauschten Ordner kommen.
        return ['EEXIST', 'ENOENT'].includes(codeOf(error) ?? '') ? 'skipped' : 'failed'
      }
    }
  }
}
