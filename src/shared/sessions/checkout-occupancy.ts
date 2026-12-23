import type { Session } from '../session'
import { containsPath, sameFolder, type PathPlatform } from '../path-containment'

export type Occupancy = false | 'blocked' | { ids: string[]; labels: string[] }

type Activity = Pick<Session, 'id' | 'cwd' | 'worktree' | 'location' | 'title' | 'status' | 'lastActivity'> & {
  resuming: boolean
  stopping: boolean
}
/** Sessions früherer Läufe und seit wann ihr Schritt abgeschlossen ist (`settledSessions`, workflows/74). */
export type SettledSessions = ReadonlyMap<string, number>

/** Sie ruht, und seit dem Ende ihres Schritts geschah in ihr nichts: Sonst schrieb ein Mensch hinein. */
function restsSince({ id, status, lastActivity, resuming, stopping }: Activity, settled: SettledSessions | undefined) {
  const at = settled?.get(id)
  return at !== undefined && status === 'free' && lastActivity <= at && !resuming && !stopping
}

/**
 * Unklare Übergänge sind nicht überstimmbar. Ausgenommen sind nur die eigene Wiederverwendung und, wenn der Aufrufer
 * `settled` nennt, die ruhenden Sessions abgeschlossener Läufe.
 */
export function terminalOccupancy(
  platform: PathPlatform,
  path: string,
  rows: Activity[],
  starting: boolean,
  reuse?: string,
  settled?: SettledSessions
): Occupancy {
  if (starting) return 'blocked'
  const present = rows.filter(
    (item) =>
      item.id !== reuse &&
      (item.worktree ? sameFolder(item.worktree, path, platform) : containsPath(path, item.cwd, platform)) &&
      (item.location !== 'nowhere' || item.resuming) &&
      !(item.location && restsSince(item, settled))
  )
  if (present.some((item) => !item.location || item.stopping || item.resuming)) return 'blocked'
  if (!present.length) return false
  return {
    ids: present.map((item) => item.id),
    labels: present.map(({ id, title }) => (title ? `${title} (${id})` : id))
  }
}

/** Die Zustimmung umfasst nur die tatsächlich angezeigten Schreiber. */
export function coveredByConsent(previous: Occupancy, current: Occupancy) {
  if (!current) return true
  if (!previous || previous === 'blocked' || current === 'blocked') return false
  return current.ids.every((id) => previous.ids.includes(id))
}
