/**
 * Port `InteractionFileCopies` mit `node:fs` (Ticket 10, Q17, sicherheit.md „Pfade kanonisch auf Zugehörigkeit
 * prüfen, Symlinks und Ausbruch ausschließen“, „bei geänderten Inhalten erneut prüfen“): Eine freigegebene Datei
 * der Umgebung kommt als Kopie nach `<Stände>/.copies/<Instanz>/<Datei-ID als Hex>`, nur für diesen Gast.
 * Kopierbar ist nur eine normale Datei mit genau einem harten Link, deren Weg ab dem kanonischen Arbeitsordner
 * ohne Verweis auskommt. Kanonischer Pfad, Gerät, Inode und SHA-256 des Inhalts binden die Freigabe: Wird die
 * Datei ersetzt, umgeschrieben oder zeigt der Weg woandershin, passt sie nicht mehr, und es wird nichts kopiert.
 * Gelesen wird genau die geprüfte Datei. Die Seite gehört dem Agenten: Eine Datei in Minimaps Datenordner lässt sich
 * nicht freigeben (agenten-zugriff/65), ebenso wenig eine mit Zugangsdaten (73).
 */
import { constants } from 'node:fs'
import { lstat, mkdir, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Refused } from '../../../shared/file-problem'
import { closedAt, RECIPIENT, type DataFolder } from '../../ports/data-folder'
import type { InteractionFileCopies } from '../../ports/interaction-packages'
import { sha256OfBytes } from '../node-hash'
import { contentRefusal, guardedDoor, openDoor, type Door, type DoorRefusal, type Opened } from './door'
import { openNoFollow } from './no-follow'

/** Höchstens so groß ist eine kopierte Datei. */
const FILE_COPY_BYTES = 4 * 1024 * 1024

const refused = <R extends string>(reason: R): Refused<R> => ({ reason })

/** Der Name einer Kopie: die ID als Hex, damit kein reservierter Name des Systems entsteht. */
const nameOf = (fileId: string): string => Buffer.from(fileId, 'utf8').toString('hex')

type Inspected = { target: string; data: Uint8Array }

/**
 * Liest eine normale Datei mit einem harten Link ohne Verweis am Ende; ihr Ziel aus wirklichem Pfad (`real`), Identität
 * und Inhalt.
 */
async function readIdentified(
  path: string,
  { real, opened }: { real: string; opened?: Opened }
): Promise<Inspected | Refused<'outside' | 'too-large'>> {
  const file = await openNoFollow(path, constants.O_RDONLY)
  try {
    await opened?.(file)
    const found = await file.stat({ bigint: true })
    if (!found.isFile() || found.nlink !== 1n) return refused('outside')
    if (found.size > BigInt(FILE_COPY_BYTES)) return refused('too-large')
    const data = new Uint8Array(await file.readFile())
    if (data.length > FILE_COPY_BYTES) return refused('too-large')
    return { target: `${real}#${found.dev}:${found.ino}#${sha256OfBytes(data)}`, data }
  } finally {
    await file.close().catch(() => undefined)
  }
}

/** Die Datei unter dem kanonischen Arbeitsordner; mit Verweis auf dem Weg `outside`. */
async function inspectAt(
  door: Door,
  workdir: string,
  path: string
): Promise<Inspected | Refused<'missing' | 'too-large'> | DoorRefusal> {
  let expected: string
  try {
    expected = join(await realpath(workdir), ...path.split('/'))
    if ((await realpath(expected)) !== expected) return refused('outside')
    if (!(await lstat(expected)).isFile()) return refused('outside')
  } catch {
    return refused('missing')
  }
  try {
    return await door.read(expected, (at, opened) => readIdentified(at, { real: expected, opened }))
  } catch {
    return refused('missing')
  }
}

/** Liest eine Kopie ohne Verweis; geöffnet wird die geprüfte Datei. Für das Schema der Gäste. */
export async function readFileCopy(
  root: string,
  fileId: string,
  limit: number
): Promise<Uint8Array | Refused<'missing' | 'too-large'>> {
  try {
    const read = await readIdentified(join(root, nameOf(fileId)), { real: root })
    if ('reason' in read) return refused(read.reason === 'too-large' ? 'too-large' : 'missing')
    return read.data.length > limit ? refused('too-large') : read.data
  } catch {
    return refused('missing')
  }
}

/** Die Kopien unter `folder` (dem Ordner der Stände in den App-Daten). */
export function interactionFileCopies(
  folder: string,
  dataFolder?: Pick<DataFolder, 'closed' | 'credentials'>
): InteractionFileCopies {
  const rootOf = (instance: string) => join(folder, '.copies', instance)
  const door = dataFolder ? guardedDoor(closedAt(dataFolder, RECIPIENT)) : openDoor
  // Vorweg für alles, was fehlt oder kein Lesen ist: Auch davon erfährt die Seite nichts.
  const inspect = async (workdir: string, path: string) => {
    const own = door.within(workdir)
    return (await contentRefusal(own, join(workdir, path))) ?? inspectAt(own, workdir, path)
  }
  return {
    async locate(workdir, path) {
      const found = await inspect(workdir, path)
      return 'reason' in found ? found : found.target
    },
    async copy({ instance, fileId, workdir, path, target }) {
      const found = await inspect(workdir, path)
      if ('reason' in found) return found
      // Zielwechsel oder neuer Inhalt seit der Freigabe: nichts kopieren.
      if (found.target !== target) return refused('outside')
      try {
        const root = rootOf(instance)
        await mkdir(root, { recursive: true, mode: 0o700 })
        await writeFile(join(root, nameOf(fileId)), found.data, { mode: 0o600 })
        return { root: await realpath(root) }
      } catch {
        return refused('failed')
      }
    },
    read: readFileCopy,
    async drop(instance) {
      await rm(rootOf(instance), { recursive: true, force: true }).catch(() => undefined)
    }
  }
}
