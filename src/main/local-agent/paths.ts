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
 * Die Pfadregeln für den Arbeitsordner, an seiner Form erkannt: Laufwerk oder UNC-Freigabe heißt Windows, sonst
 * `posix`. Für die Form eines Pfads vom Modell (`entryOf`) gleichen sich Linux und macOS; macOS vergleicht Namen aber
 * nach NFC (`containsPath`), das berücksichtigt `targetEntry`.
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

/**
 * Wo `target`, ein Pfad nach `realpath`, im Arbeitsordner liegt, als Eintrag in der Schreibung von `target`; `''` für
 * den Arbeitsordner selbst. Ohne Laufwerk vergleicht er nach NFC wie macOS (`containsPath` mit `darwin`): Dort gibt
 * `realpath` die Schreibung der Platte (oft NFD), der Arbeitsordner kann NFC sein. Unter Linux schadet das nicht: Ob
 * `target` darin liegt, prüfte der Datei-Port schon nach den Regeln des Systems (`resolve`); hier entsteht nur der
 * Eintrag, und der behält die Schreibung des Ziels, damit ripgrep ihn findet.
 */
export function targetEntry(folder: string, target: string): string | undefined {
  if (pathRulesOf(folder) === 'win32') return entryInside(folder, target, 'win32')
  const entry = entryInside(folder, target, 'darwin')
  if (!entry) return entry
  const parts = target.split('/').filter((part) => part !== '')
  return parts.slice(-entry.split('/').length).join('/')
}
