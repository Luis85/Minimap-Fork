/**
 * Was eine Liste jemandem zeigt, dem nicht jeder Ort offen steht (agenten-zugriff/65): Ein gesperrter Ordner fehlt, und
 * ein Verweis dorthin sieht aus wie einer nach außen, gleich was dahinter liegt. Eine Datei, deren Inhalt zu ist, steht
 * mit Namen da, aber ohne Stempel (agenten-zugriff/78). Ohne Regel bleibt alles, wie es ist.
 */
import { realpath, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { mapLimited } from '../../../shared/util/map-limited'
import type { FileCheck } from '../../ports/data-folder'
import type { FolderEntry, PathLinkTarget } from '../../ports/environment-files'
import { isClosed, type Door } from './door'
import { inside, linkTarget } from './resolve'

const elsewhere: PathLinkTarget = { kind: 'file', where: 'outside' }

/** Wohin ein Verweis zeigt (`FolderEntry.link`), gelesen am selben Ziel, nach dem die Regel gefragt ist. */
export function linkSeen(door: Door, environment: string): (path: string) => Promise<PathLinkTarget> {
  if (!door.closed) return (path) => linkTarget(environment, path)
  return async (path) => {
    try {
      const target = await realpath(path)
      const isFolder = await door.look(target, async (found) => (await stat(found)).isDirectory())
      if (typeof isFolder === 'object') return elsewhere
      return { kind: isFolder ? 'folder' : 'file', where: inside(environment, target) ? 'inside' : 'outside' }
    } catch {
      return (await isClosed(door, path)) ? elsewhere : 'broken'
    }
  }
}

/** Die Einträge von `folder` ohne die gesperrten Ordner. `folder` ist der Pfad aus dem Schritt der Tür, selbst offen. */
export async function withoutClosed(door: Door, folder: string, listed: FolderEntry[]): Promise<FolderEntry[]> {
  // Nur wo Gesperrtes darunter liegt, kann ein Ordner der Liste gesperrt sein.
  if (!listed.some(({ kind }) => kind === 'folder') || !(await isClosed(door, folder, { follow: false, tree: true })))
    return listed
  const shown = await Promise.all(
    listed.map(
      async ({ name, kind }) => kind !== 'folder' || !(await isClosed(door, join(folder, name), { follow: false }))
    )
  )
  return listed.filter((_entry, index) => shown[index])
}

/** So viele Dateien fragt die Liste zugleich nach ihrem Inhalt. */
const PARALLEL_ASKED = 32

/** Ob der Inhalt einer gewöhnlichen Datei in `folder` zu ist; ohne `ClosedAt.filesIn` jede für sich gefragt. */
const filesIn = async (door: Door, folder: string, follow: boolean): Promise<FileCheck> =>
  (await door.closed?.filesIn?.(folder, { follow })) ??
  ((name) => isClosed(door, join(folder, name), { follow: false, content: true }))

/**
 * Nimmt `listed` den Stempel jeder Datei, deren Inhalt für den Aufrufer zu ist (agenten-zugriff/78): Wer sich zu einem
 * Stempel gemerkt hat, was in der Datei stand, gäbe es ihm sonst, ohne dass jemand die Datei liest. So fragt jedes
 * Gedächtnis über diesem Port bei jeder Auflistung neu und nach der Liste, wie sie jetzt ist. `folder`: der Ordner aus dem
 * Schritt der Tür; `named`: wie der Aufrufer ihn nennt, wenn ein Verweis dazwischen liegt. Beide zählen (`contentRefusal`).
 */
export async function withoutClosedStamps(
  door: Door,
  { folder, named }: { folder: string; named: string | undefined },
  listed: FolderEntry[]
): Promise<FolderEntry[]> {
  if (!door.closed || !listed.some(({ stamp }) => stamp !== undefined)) return listed
  const checks = await Promise.all([
    filesIn(door, folder, false),
    ...(named === undefined ? [] : [filesIn(door, named, true)])
  ])
  return mapLimited(listed, PARALLEL_ASKED, async (entry) => {
    if (entry.stamp === undefined) return entry
    for (const isShut of checks) if (await isShut(entry.name)) return { ...entry, stamp: undefined }
    return entry
  })
}
