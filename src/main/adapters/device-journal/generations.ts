/** E337: Die Generationen des Geräteprotokolls zählen nach ihrer Nummer, nicht nach der Änderungszeit. */
import { lstat, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'

export function generation(name: string) {
  const number = Number(/^device-actions-(\d{4,16})\.jsonl$/.exec(name)?.[1])
  return Number.isSafeInteger(number) &&
    number > 0 &&
    name === `device-actions-${String(number).padStart(4, '0')}.jsonl`
    ? number
    : 0
}

function missing(error: unknown): undefined {
  if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'ENOENT') throw error
}

async function stamp(path: string) {
  const file = await lstat(path, { bigint: true })
  if (!file.isFile() || !file.ino || file.nlink !== 1n || !file.size || file.size > 1_048_576n) return
  return [file.dev, file.ino, file.size, file.mtimeNs, file.ctimeNs].join(':')
}

async function stable(folder: string, path: string, valid: (path: string) => Promise<boolean>) {
  const before = await stamp(path)
  if (!before || !(await valid(path))) return false
  return (await lstat(folder)).isDirectory() && (await stamp(path)) === before
}

/** Nur bekannte, vollständige Generationen zählen. Ein Wechsel während der Prüfung schützt auch ältere Dateien. */
export async function pruneGenerations(
  folder: string,
  valid: (path: string) => Promise<boolean>,
  limit = 20
): Promise<string[]> {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError()
  if (!(await lstat(folder).catch(missing))?.isDirectory()) return []
  const names = (await readdir(folder).catch(missing)) ?? []
  const files = names
    .flatMap((name) => {
      const number = generation(name)
      return number ? [{ name, number }] : []
    })
    .sort((a, b) => b.number - a.number)
  const removed: string[] = []
  if (files.length <= limit) return removed
  let kept = 0
  for (const { name } of files) {
    const path = join(folder, name)
    try {
      if (!(await stable(folder, path, valid))) continue
      kept++
      if (kept <= limit) continue
      await unlink(path)
      removed.push(name)
    } catch (error) {
      // Ein anderer Build kann dieselbe Generation bereits aufgeräumt haben.
      missing(error)
    }
  }
  return removed
}
