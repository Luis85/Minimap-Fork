import type { remotePulls as german } from '../de/remote-pulls'

export const remotePulls: typeof german = {
  status: {
    open: 'Open',
    draft: 'Draft',
    unpublished: 'On the computer only',
    merged: 'Accepted',
    closed: 'Closed',
    unknown: 'Unknown'
  },
  lanes: {
    question: 'Needs you',
    running: 'Autopilot working',
    queued: 'Waiting for Autopilot',
    review: 'For review',
    open: 'Open'
  },
  /** Über dem Backlog (`PullFilters.vue`). */
  filter: {
    name: 'Filter and sort',
    lane: 'Status',
    stage: 'Stage',
    ci: 'Checks',
    sort: 'Sort',
    clear: 'Clear filters'
  },
  sorts: { status: 'By status', newest: 'Recently updated', oldest: 'Least recently updated' },
  row: {
    noNumber: 'No number',
    waits: {
      answer: 'Waiting for your answer',
      ci: 'Check failed',
      conflict: 'Resolve conflict',
      review: 'Ready for review',
      merge: 'Ready to accept'
    },
    chat: 'Chat is working'
  },
  synced: 'Synced',
  built: ({ built, total }: { built: number; total: number }): string => `${built} of ${total} tickets built`,
  one: 'Work',
  sessions: 'Sessions',
  noWorktree: 'None',
  unlinked: 'Session started but not linked to the work.',
  empty: 'No work in the open projects',
  unread: 'Work could not be read',
  oneUnread: 'Work not readable',
  worktree: 'Worktree',
  gone: 'This work is no longer available.',
  neverSynced: 'Not synced yet',
  noServer: 'On this computer only',
  fetchFailed: 'Git server unreachable',
  branches: 'Other branches',
  distance: ({ ahead, behind }: { ahead: number; behind: number }): string => `${ahead} ahead, ${behind} behind`,
  ci: { passed: 'Checks passed', failed: 'Check failed', pending: 'Checks running' },
  blocked: 'Blocked',
  blockedBy: (refs: string): string => `Blocked by ${refs}`,
  check: {
    passed: 'Passed',
    failed: 'Failed',
    running: 'Running',
    skipped: 'Skipped',
    cancelled: 'Cancelled',
    unknown: 'Unknown'
  },
  tickets: 'Tickets',
  ticketUnread: 'Not readable',
  details: 'Details',
  branch: 'Branch',
  commits: (count: number, more: boolean): string => (count === 1 ? '1 commit' : `${count}${more ? '+' : ''} commits`),
  files: (count: number): string => (count === 1 ? '1 file' : `${count} files`),
  cut: 'Shortened',
  gap: { none: 'No diff', cut: 'Diff shortened', large: 'Diff too large', same: 'No changed lines' },
  newest: (shown: number, total: number): string => `Latest ${shown} of ${total}`,
  first: (shown: number, total: number): string => `First ${shown} of ${total}`,
  failedChecks: (count: number): string => (count === 1 ? '1 check failed' : `${count} checks failed`),
  /** Legt `fixChecks` in das Eingabefeld, ohne zu senden. */
  suggestFix: 'Suggest a prompt',
  fixChecks: (names: string): string => `Fix the failed checks: ${names}`,
  noChecks: 'No checks',
  noComments: 'No comments',
  noDiff: 'No diff available',
  notRead: 'Nothing read from the platform',
  without: (parts: string[], reason: string): string =>
    parts.length ? `Without ${new Intl.ListFormat('en').format(parts)}: ${reason}` : reason,
  problem: {
    limited: 'GitHub limit reached',
    offline: 'Platform not reachable',
    'signed-out': 'Not signed in',
    unavailable: 'Unavailable',
    stale: 'Out of date',
    missing: 'Branch not found on the PC',
    conflict: 'Conflicting records on the PC',
    busy: 'Another action is running',
    unsupported: 'Repository not supported'
  }
}
