/** Wo die Release-Dateien liegen: `<Basisordner>/releases/plan/<version>.md` (Festlegung 4). Ohne Dateizugriff. */
import { childEntry, type EntryPath } from '../brands'
import { relativePath } from '../workflow/paths'
import { releaseFileName } from './version'

/** Der Ordner zum Basisordner `root`; `undefined`, wenn dieser kein Pfad in der Umgebung ist. */
export function planFolder(root: string): EntryPath | undefined {
  const base = relativePath(root)
  return base === undefined ? undefined : childEntry(base, 'releases', 'plan')
}

/** Die Datei einer Version, die `isReleaseVersion` angenommen hat. */
export function planEntry(root: string, version: string): EntryPath | undefined {
  const folder = planFolder(root)
  return folder === undefined ? undefined : childEntry(folder, releaseFileName(version))
}
