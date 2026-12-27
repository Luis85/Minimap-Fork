/** Ließe sich ein Eintrag bewegen? Umbenennen und zurück, siehe `probeMove` im Port. */
import { randomBytes } from 'node:crypto'
import type { Stats } from 'node:fs'
import { link, lstat, readdir, readlink, rename, symlink, unlink } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import type { Refused } from '../../ports/environment-files'
import { platform } from '../platform'
import { reasonOf } from './reasons'
import { marked } from './write'

const PROBE_STALE_MS = 60 * 60 * 1000
const PROBE_NAME = /^\.(.+)\.minimap-[0-9a-f]{12}\.probe$/

/**
 * Benennt eine Probe zurück, ohne zu überschreiben, was inzwischen unter dem
 * Namen entstanden ist: `rename` überschriebe unter POSIX eine Datei ohne
 * Rückfrage. Eine Datei bekommt den Namen mit `link` (scheitert mit `EEXIST`
 * an allem, was dort liegt) und verliert dann den Probenamen; ohne harte
 * Verweise (FAT, exFAT, manche Netzlaufwerke) bleibt sie als Probe liegen,
 * lieber als zu überschreiben. Ein Verweis entsteht neu mit `symlink`, das
 * ebenso an allem scheitert; unter Windows (Art des Verweises, Rechte) bleibt
 * er liegen. Ein Ordner geht nur mit `rename`: Unter POSIX ersetzt das nur
 * einen leeren Ordner (sonst `ENOTEMPTY`, auf eine Datei `ENOTDIR`), unter
 * Windows gar nichts. Die Lücke ist also ein leerer Ordner, der zwischen der
 * Prüfung und dem Umbenennen entsteht: Er geht verloren, Inhalt nicht.
 */
async function restoreProbe(probe: string, original: string, found: Stats): Promise<void> {
  if (found.isDirectory()) {
    await rename(probe, original)
    return
  }
  if (found.isSymbolicLink()) {
    if (platform.id === 'win32') return
    await symlink(await readlink(probe), original)
  } else {
    await link(probe, original)
  }
  await unlink(probe)
}

/**
 * Eine `.probe`-Datei ist der Eintrag selbst unter dem Namen der Probe, nicht
 * ein Rest: Bricht die App zwischen Umbenennen und Zurückbenennen ab, liegt er
 * dort, und löschen darf ihn niemand. Aufräumen heißt zurückbenennen, wenn der
 * Name wieder frei ist, ohne zu überschreiben (`restoreProbe`). Frisch
 * Umbenanntes (Änderungszeit unter einer Stunde) gehört einer laufenden Probe
 * und bleibt.
 */
async function restoreProbes(folder: string): Promise<void> {
  const names = await readdir(folder).catch(() => [] as string[])
  for (const name of names) {
    const original = PROBE_NAME.exec(name)?.[1]
    if (original === undefined) continue
    const probe = join(folder, name)
    const found = await lstat(probe).catch(() => undefined)
    if (!found || Date.now() - found.ctimeMs <= PROBE_STALE_MS) continue
    const taken = await lstat(join(folder, original)).then(
      () => true,
      () => false
    )
    if (!taken) await restoreProbe(probe, join(folder, original), found).catch(() => undefined)
  }
}

/** Benennt `path` kurz um und zurück, siehe `probeMove` im Port. */
export function probeAt(path: string): Promise<'movable' | (Refused & { leftAs?: string })> {
  return marked(path, async () => {
    await restoreProbes(dirname(path))
    const probe = join(dirname(path), `.${basename(path)}.minimap-${randomBytes(6).toString('hex')}.probe`)
    try {
      await rename(path, probe)
    } catch (error) {
      return reasonOf(error)
    }
    try {
      await rename(probe, path)
      return 'movable'
    } catch (error) {
      return { ...reasonOf(error), leftAs: basename(probe) }
    }
  })
}
