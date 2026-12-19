/**
 * Port `InteractionFileCopies` mit `node:fs` (Ticket 10, Q17, sicherheit.md „Pfade kanonisch auf Zugehörigkeit
 * prüfen, Symlinks und Ausbruch ausschließen“): Eine freigegebene Datei der Umgebung kommt als Kopie nach
 * `<Stände>/.copies/<Instanz>/<Datei-ID als Hex>`, nur für diesen Gast. Kopierbar ist nur eine normale Datei mit
 * genau einem harten Link, deren Weg ab dem kanonischen Arbeitsordner ohne Verweis auskommt. Die Identität aus
 * kanonischem Pfad, Gerät und Inode bindet die Freigabe: Wird die Datei ersetzt oder zeigt der Weg woandershin,
 * passt sie nicht mehr, und es wird nichts kopiert. Gelesen wird genau die geprüfte Datei.
 */
import { constants } from 'node:fs'
import { lstat, mkdir, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Refused } from '../../../shared/file-problem'
import type { FileCopyReason, InteractionFileCopies } from '../../ports/interaction-packages'
import { openNoFollow } from './no-follow'

/** Höchstens so groß ist eine kopierte Datei. */
export const FILE_COPY_BYTES = 4 * 1024 * 1024

const refused = <R extends string>(reason: R): Refused<R> => ({ reason })

/** Der Name einer Kopie: die ID als Hex, damit kein reservierter Name des Systems entsteht. */
const nameOf = (fileId: string): string => Buffer.from(fileId, 'utf8').toString('hex')

/** Der erwartete Pfad unter dem kanonischen Arbeitsordner und seine Identität; mit Verweis auf dem Weg `outside`. */
async function locate(workdir: string, path: string): Promise<string | Refused<'outside' | 'missing'>> {
  let expected: string
  try {
    expected = join(await realpath(workdir), ...path.split('/'))
    if ((await realpath(expected)) !== expected) return refused('outside')
  } catch {
    return refused('missing')
  }
  try {
    const checked = await lstat(expected, { bigint: true })
    if (!checked.isFile() || checked.nlink !== 1n) return refused('outside')
    return `${expected}#${checked.dev}:${checked.ino}`
  } catch {
    return refused('missing')
  }
}

/** Liest die Datei, wenn die geöffnete noch `target` ist; sonst `outside`. */
async function readTarget(target: string, limit: number): Promise<Uint8Array | Refused<FileCopyReason>> {
  const at = target.lastIndexOf('#')
  const path = target.slice(0, at)
  const file = await openNoFollow(path, constants.O_RDONLY)
  try {
    const opened = await file.stat({ bigint: true })
    if (!opened.isFile() || opened.nlink !== 1n || `${path}#${opened.dev}:${opened.ino}` !== target)
      return refused('outside')
    if (opened.size > BigInt(limit)) return refused('too-large')
    const data = await file.readFile()
    return data.length > limit ? refused('too-large') : new Uint8Array(data)
  } finally {
    await file.close().catch(() => undefined)
  }
}

/** Liest eine Kopie ohne Verweis; geöffnet wird die geprüfte Datei. Für das Schema der Gäste. */
export async function readFileCopy(
  root: string,
  fileId: string,
  limit: number
): Promise<Uint8Array | Refused<'missing' | 'too-large'>> {
  try {
    const path = join(root, nameOf(fileId))
    const checked = await lstat(path, { bigint: true })
    if (!checked.isFile()) return refused('missing')
    const data = await readTarget(`${path}#${checked.dev}:${checked.ino}`, limit)
    if ('reason' in data) return refused(data.reason === 'too-large' ? 'too-large' : 'missing')
    return data
  } catch {
    return refused('missing')
  }
}

/** Die Kopien unter `folder` (dem Ordner der Stände in den App-Daten). */
export function interactionFileCopies(folder: string): InteractionFileCopies {
  const rootOf = (instance: string) => join(folder, '.copies', instance)
  return {
    locate,
    async copy({ instance, fileId, workdir, path, target }) {
      const now = await locate(workdir, path)
      if (typeof now !== 'string') return now
      if (now !== target) return refused('outside')
      try {
        const data = await readTarget(target, FILE_COPY_BYTES)
        if ('reason' in data) return data
        const root = rootOf(instance)
        await mkdir(root, { recursive: true, mode: 0o700 })
        await writeFile(join(root, nameOf(fileId)), data, { mode: 0o600 })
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
