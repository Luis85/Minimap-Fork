import type { WorktreeView } from '../../shared/git/worktrees'
import type { Session } from '../../shared/session'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import { isLiveSession } from '../../shared/workflow/board'
import type { GitCli } from '../ports/git-cli'
import { advance } from './sync'

/** Nur eigene, ruhende Worktrees auf demselben Branch wie beim Lesen der Liste (Q100). */
export async function advanceOwned(
  git: GitCli,
  remote: string,
  trees: readonly WorktreeView[],
  sessions: readonly Session[] | undefined,
  platform: PathPlatform,
  active: () => boolean = () => true
) {
  const issues = new Map<string, 'dirty' | 'diverged'>()
  if (!sessions) return issues
  for (const tree of trees) {
    const { path, branch } = tree
    if (!branch || tree.automaticBranch !== branch || tree.lockedByOther || tree.state?.kind === 'missing') continue
    if (sessions.some((s) => s.worktree && sameFolder(s.worktree, path, platform) && isLiveSession(s))) continue
    const checked = await git.currentBranch(path)
    if ('reason' in checked || checked.exitCode !== 0 || checked.stdout.trim() !== branch) continue
    const tip = await git.remoteTip(path, remote, branch)
    if ('reason' in tip || tip.exitCode !== 0) continue
    if (!active()) break
    const reason = await advance(git, path, tip.stdout.trim(), active)
    if (reason) issues.set(path, reason)
  }
  return issues
}
