import type { AbsolutePath } from '../../shared/brands'
import type { WorktreeView } from '../../shared/git/worktrees'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { Session } from '../../shared/session'
import { isLiveSession } from '../../shared/workflow/board'
import type { RunsStore } from './runs-store'
import { ownedWorktrees } from './owned-worktrees'

/** Vor jedem Entfernen die Sessions neu lesen. Die letzte Prüfung übernimmt Git unter der Reservierung. */
export async function cleanupOwned(
  root: AbsolutePath,
  trees: readonly WorktreeView[],
  runs: RunsStore,
  platform: PathPlatform,
  sessions: () => Promise<readonly Session[] | undefined>,
  clean: (tree: WorktreeView) => Promise<boolean>
) {
  for (const tree of ownedWorktrees(trees, runs.runs(root), platform)) {
    if (tree.state?.kind !== 'merged' || tree.lockedByOther || !tree.branch) continue
    const listed = await sessions()
    if (!listed) return
    if (listed.some((s) => s.worktree && sameFolder(s.worktree, tree.path, platform) && isLiveSession(s))) continue
    if (!(await clean(tree))) continue
    const cleanedAt = Date.now()
    runs.update(root, (entries) => {
      const last = entries.findLast(
        (run) => run.worktree && !run.reason && sameFolder(run.worktree, tree.path, platform)
      )
      return entries.map((run) => (run === last ? { ...run, cleanedAt } : run))
    })
  }
}
