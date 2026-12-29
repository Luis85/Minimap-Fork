/**
 * Was sich seit dem vorigen Lesen in den abonnierten Branches tat (remote-control/236). Ein Branch, den der vorige Stand
 * nicht nennt, wird nur gemerkt; `null` heißt: Es gab ihn nicht.
 */
import type { BranchHead } from '../ports/pull-request-watch'
import type { WatchedState } from './watch-compare'

type Heads = NonNullable<WatchedState['branches']>
type Commit = NonNullable<BranchHead['commit']>

export interface BranchChange {
  branch: BranchHead['branch']
  change: 'pushed' | 'rewritten' | 'deleted'
  /** Fehlt, wenn es den Branch vorher nicht gab. */
  from?: Commit
  /** Fehlt, wenn es ihn nicht mehr gibt. */
  to?: Commit
  /** Fehlt, wenn GitHub sie nicht nennt. */
  commits?: number
}

function changeOf(before: Commit | null, { branch, commit, commits, rewritten }: BranchHead): BranchChange | undefined {
  if (before === commit) return undefined
  const from = before ? { from: before } : {}
  if (!commit) return { branch, change: 'deleted', ...from }
  const change = rewritten ? 'rewritten' : 'pushed'
  return { branch, change, ...from, to: commit, ...(commits !== undefined && { commits }) }
}

export function compareBranches(previous: Heads | undefined, read: readonly BranchHead[]) {
  const changes = read.flatMap((now) => {
    const before = previous?.[now.branch]
    return before === undefined ? [] : (changeOf(before, now) ?? [])
  })
  return { branches: Object.fromEntries(read.map(({ branch, commit }) => [branch, commit])), changes }
}
