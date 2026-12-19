/**
 * Ein Pfad vom Modell als Eintrag im Arbeitsordner (G4). Hier nur die Form: relativ, mit `/`, ohne `..`; ein
 * absoluter Pfad zählt nur, wenn er im Arbeitsordner beginnt, unter Windows ohne Groß und klein (`c:\` wie `C:\`). Ob das Ziel nach dem Auflösen aller Verweise dort
 * liegt, prüft der Datei-Port bei jedem Aufruf selbst (`resolve` in `adapters/node-files/resolve.ts`).
 */
import { ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import { entryInside, type PathPlatform } from '../../shared/path-containment'
import { relativePath } from '../../shared/workflow/paths'

const slashed = (value: string): string => value.trim().replace(/\\/g, '/')

/** Ein absoluter Pfad unter Windows: mit Laufwerk oder als UNC-Freigabe. */
const WINDOWS_ABSOLUTE = /^([A-Za-z]:)?[\\/]/

/**
 * Die Pfadregeln für den Arbeitsordner, an seiner Form erkannt: Laufwerk oder UNC-Freigabe heißt Windows. Unter
 * macOS gilt dieselbe genaue Schreibung wie unter Linux (`containsPath`), darum genügt `posix`.
 */
export const pathRulesOf = (folder: string): PathPlatform => (/^([A-Za-z]:[\\/]|\\\\)/.test(folder) ? 'win32' : 'posix')

/** Der Eintrag zu `value`; `''` und `.` sind der Arbeitsordner selbst, nur mit `allowRoot`. */
export function entryOf(
  folder: AbsolutePath,
  value: string,
  allowRoot: boolean,
  platform: PathPlatform = pathRulesOf(folder)
): EntryPath | Refused<'outside' | 'not-a-file'> {
  // Laufwerk und Ordner vergleicht Windows ohne Groß und klein (`containsPath`); sonst gilt der Vergleich unten.
  const inside =
    platform === 'win32' && WINDOWS_ABSOLUTE.test(value.trim()) && entryInside(folder, value.trim(), 'win32')
  let path = slashed(typeof inside === 'string' ? inside : value)
  const base = slashed(folder).replace(/\/+$/, '')
  if (path === base) path = ''
  else if (path.startsWith(`${base}/`)) path = path.slice(base.length + 1)
  if (path === '.' || path === './') path = ''
  const entry = relativePath(path, allowRoot)
  if (entry !== undefined) return entry
  return path.replace(/^(\.\/)+/, '').replace(/\/+$/, '') === '' ? { reason: 'not-a-file' } : { reason: 'outside' }
}

/** Der Ordner über einem Eintrag. */
export const parentEntry = (entry: EntryPath): EntryPath =>
  entry.includes('/') ? (entry.slice(0, entry.lastIndexOf('/')) as EntryPath) : ROOT_ENTRY
