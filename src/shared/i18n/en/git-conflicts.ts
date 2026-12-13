/** Pull on diverged branches and merge/rebase conflicts (git-integration/09, I4, I8, I9, I23). */
import type { OpenOperation } from '../../git/git-actions'
import type { GitConflictsMessages } from '../de/git-conflicts'

const operationName = (operation: OpenOperation): string => (operation === 'rebase' ? 'Rebase' : 'Merge')

export const gitConflicts: GitConflictsMessages = {
  groupTitle: 'Conflicts',
  resolve: 'Mark as resolved',
  operationStatus: (operation: OpenOperation, conflicts: number): string => {
    const running = operation === 'rebase' ? 'Rebase in progress' : 'Merge in progress'
    if (conflicts === 0) return `${running} – conflicts resolved`
    const count = conflicts === 1 ? '1 conflict' : `${conflicts} conflicts`
    return `${running} – ${count}`
  },
  diverged: {
    title: 'Branches diverged',
    body: (upstream: string | null): string =>
      upstream
        ? `The branch and ${upstream} have diverged and cannot be fast-forwarded.`
        : 'The local branch and its upstream have diverged and cannot be fast-forwarded.',
    local: 'Local',
    upstreamFallback: 'Upstream',
    merge: 'Merge',
    rebase: 'Rebase'
  },
  dock: {
    abort: 'Abort',
    solveWithClaude: 'Resolve with Claude',
    continue: 'Continue',
    mergeMessageLabel: 'Merge commit message',
    mergeMessage: (branch: string | null, upstream: string | null): string => {
      if (upstream && branch) return `Merge ${upstream} into ${branch}`
      if (upstream) return `Merge ${upstream}`
      return 'Merge commit'
    },
    steps: {
      abort: 'Abort',
      continue: 'Continue'
    }
  },
  abortConfirm: {
    title: (operation: OpenOperation): string => `Abort ${operation}?`,
    body: (operation: OpenOperation, openConflicts: number): string => {
      const base = `The ongoing ${operation} will be aborted and the branch reset to its previous state.`
      return openConflicts === 0 ? `${base} Conflicts you already resolved will be lost.` : base
    },
    action: (operation: OpenOperation): string => `Abort ${operation}`
  },
  continueSessions: {
    title: (operation: OpenOperation): string => `Continue ${operation}?`,
    action: 'Continue'
  },
  claude: {
    sessionName: 'Resolve conflicts',
    prompt: (
      operation: OpenOperation,
      paths: readonly string[],
      branch: string | null,
      upstream: string | null
    ): string => {
      const context = branch && upstream ? ` (${branch} ← ${upstream})` : branch ? ` (${branch})` : ''
      const files = paths.map((path) => `- ${path}`).join('\n')
      return (
        `Resolve the ${operationName(operation).toLowerCase()} conflicts${context} in the following files:\n` +
        `${files}\n\n` +
        `Remove all conflict markers, verify the result, and stage each resolved file with \`git add\`. ` +
        `Do not run \`git ${operation} --continue\` yet so I can review the changes first.`
      )
    }
  }
}
