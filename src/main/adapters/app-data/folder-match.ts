/** Woran ein Eintrag in den Daten der App als der eines Ordners zu erkennen ist (ADR 0048). */
import { containsPath, folderKey, type PathPlatform } from '../../../shared/path-containment'
import { isRecord } from '../../../shared/util/as-object'
import type { Place } from './folder-rules'

/** Ob ein Text einen der Ordner nennt: als Pfad, als Schlüssel mit Pfad darin oder als Hash. */
export interface Matcher {
  isPath(text: string): boolean
  isKey(key: string): boolean
}

/** Ein Schlüssel wie `["<Umgebung>","<Ticket>"]`. */
export function tupleOf(key: string): unknown[] {
  if (!key.startsWith('[')) return []
  try {
    const parsed: unknown = JSON.parse(key)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function pathMatcher(folders: readonly string[], platform: PathPlatform): Matcher['isPath'] {
  // `folderKey` faltet unter Windows mehr als A bis Z; darum zählt auch der Vergleich der gefalteten Pfade.
  const folded = folders.map((folder) => folderKey(folder, platform))
  return (text) =>
    folders.some((folder) => containsPath(folder, text, platform)) ||
    folded.some((folder) => containsPath(folder, folderKey(text, platform), platform))
}

/** Der Pfad in einem Schlüssel wie `folder:<Pfad>` und was davor steht. */
export function ownKeyPath(key: string): { prefix: string; path: string } {
  const prefix = /^(?:folder|last):/.exec(key)?.[0] ?? ''
  return { prefix, path: key.slice(prefix.length) }
}

export const keyMatcher = (isPath: Matcher['isPath'], hashes: ReadonlySet<string>): Matcher => ({
  isPath,
  isKey: (key) =>
    hashes.has(key) ||
    isPath(ownKeyPath(key).path) ||
    tupleOf(key).some((part) => typeof part === 'string' && isPath(part))
})

/** Ob ein Eintrag selbst seinen Ordner nennt; sein Schlüssel zählt extra. */
export const isOwned = (entry: unknown, { owner = [], isPath }: Place, matcher: Matcher): boolean =>
  isPath && typeof entry === 'string'
    ? matcher.isPath(entry)
    : isRecord(entry) && owner.some((field) => typeof entry[field] === 'string' && matcher.isPath(entry[field]))
