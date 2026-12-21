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
    if (!active()) break
    if (!available(tree, sessions, platform)) continue
    const tip = await target(git, remote, tree)
    if (!tip) continue
    const reason = await advance(git, tree.path, tip, active)
    if (reason) issues.set(tree.path, reason)
  }
  return issues
}

function available(tree: WorktreeView, sessions: readonly Session[], platform: PathPlatform) {
  if (tree.lockedByOther || tree.state?.kind === 'missing') return false
  return !sessions.some((s) => s.worktree && sameFolder(s.worktree, tree.path, platform) && isLiveSession(s))
}
async function target(git: GitCli, remote: string, { path, branch, automaticBranch }: WorktreeView) {
  if (!branch || automaticBranch !== branch) return
  const checked = await git.currentBranch(path)
  if ('reason' in checked || checked.exitCode !== 0 || checked.stdout.trim() !== branch) return
  const tip = await git.remoteTip(path, remote, branch)
  if (!('reason' in tip) && tip.exitCode === 0) return tip.stdout.trim()
}
