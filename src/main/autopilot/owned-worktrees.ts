import type { AutopilotRun } from '../../shared/autopilot/runs'
import type { WorktreeView } from '../../shared/git/worktrees'
import { ownsTicket } from '../../shared/git/worktree-preselect'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import { ticketLocation } from '../../shared/workflow/markdown'

/** Ein Branchname allein belegt keinen lokalen Lauf. Der Pfad muss zum Ticket des Laufs passen. */
export function ownedWorktrees(
  worktrees: readonly WorktreeView[],
  runs: readonly AutopilotRun[],
  platform: PathPlatform
) {
  return worktrees.filter((tree) => {
    if (!tree.branch || tree.automaticBranch !== tree.branch) return false
    const run = runs.findLast((item) => item.worktree && !item.reason && sameFolder(item.worktree, tree.path, platform))
    if (!run || run.cleanedAt !== undefined || run.start < tree.since - 60000) return false
    const ticket = ticketLocation(run.ticket)
    return ticket && ownsTicket(tree.owner, ticket)
  })
}
