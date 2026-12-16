import type { Session } from '../session'
import { containsPath, sameFolder, type PathPlatform } from '../path-containment'

/** Frei, unklar (nicht teilbar) oder von Sessions belegt, die ein manueller Start teilen darf (ADR 0024). */
export type Occupancy = false | 'blocked' | 'shared'

type Activity = Pick<Session, 'id' | 'cwd' | 'worktree' | 'location'> & {
  resuming: boolean
  stopping: boolean
}

/** Unklare Übergänge sind nicht überstimmbar. Nur die eigene Wiederverwendung ist ausgenommen. */
export function terminalOccupancy(
  platform: PathPlatform,
  path: string,
  rows: Activity[],
  starting: boolean,
  reuse?: string
): Occupancy {
  if (starting) return 'blocked'
  const present = rows.filter(
    (item) =>
      item.id !== reuse &&
      (item.worktree ? sameFolder(item.worktree, path, platform) : containsPath(path, item.cwd, platform)) &&
      (item.location !== 'nowhere' || item.resuming)
  )
  if (present.some((item) => !item.location || item.stopping || item.resuming)) return 'blocked'
  return present.length ? 'shared' : false
}
