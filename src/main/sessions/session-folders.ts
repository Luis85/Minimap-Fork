/**
 * An welchen Ordnern sich zwischen zwei gemeldeten Listen von Sessions etwas geändert hat (remote-control/313): Dort
 * lohnt ein neuer Blick des Beobachters der Worktrees, in allen anderen nicht.
 */
import type { Session } from '../../shared/session'

/** Eine Session, wie der Vergleich sie braucht: ihr Ordner und in einem Worktree auch ihr Status. */
type Place = Pick<Session, 'cwd'> & { status?: string | undefined }

/** In einem Worktree zählt auch der Status: Wechselt er, hat der Agent wohl committet (worktree-management/21). */
export const placesOf = (sessions: readonly Pick<Session, 'cwd' | 'status' | 'worktree'>[]): Place[] =>
  sessions.map(({ cwd, status, worktree }) => ({ cwd, status: worktree ? status : undefined }))

/** Die Ordner, in denen Sessions kamen, gingen oder den Status wechselten; die Reihenfolge der Liste zählt nicht. */
export function changedFolders(before: readonly Place[], now: readonly Place[]): string[] {
  const left = new Map<string, { cwd: string; count: number }>()
  const count = (places: readonly Place[], by: 1 | -1) => {
    for (const { cwd, status } of places) {
      const key = `${cwd}\n${status ?? ''}`
      left.set(key, { cwd, count: (left.get(key)?.count ?? 0) + by })
    }
  }
  count(now, 1)
  count(before, -1)
  return [...new Set([...left.values()].flatMap((one) => (one.count === 0 ? [] : [one.cwd])))]
}
