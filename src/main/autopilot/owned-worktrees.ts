import type { WorktreeView } from '../../shared/git/worktrees'

/** Die Herkunft bleibt auch dann erhalten, wenn der Lauf aus dem Verlauf fällt. */
export function ownedWorktrees(worktrees: readonly WorktreeView[]) {
  return worktrees.filter((tree) => tree.owner.kind === 'ticket' && tree.branch && tree.branch === tree.automaticBranch)
}
