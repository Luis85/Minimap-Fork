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
  /** Über dem Backlog (`PullFilters.vue`). */
  filter: {
    name: 'Filter and sort',
    sort: 'Sort',
    waiting: 'Needs you',
    stage: 'Stage',
    done: 'Done',
    clear: 'Clear filters'
  },
  views: { name: 'View', work: 'Work', features: 'Features' },
  features: {
    across: 'Across features',
    loose: 'No epic',
    count: (count: number): string => (count === 1 ? '1 feature' : `${count} features`),
    inWork: (count: number): string => `${count} in progress`,
    open: (count: number): string => `${count} open`,
    needs: (count: number): string => (count === 1 ? '1 needs you' : `${count} need you`),
    chatWaits: 'Chat is waiting for your answer',
    more: (count: number): string => `Show ${count} more`,
    less: 'Show less',
    empty: 'No features in this project',
    unread: 'Features could not be read',
    one: 'Feature',
    gone: 'This feature no longer exists',
    yours: 'Needs you',
    work: 'In progress',
    besides: 'Also in progress',
    tickets: { open: 'Open', built: 'Built, to verify', human: 'Waiting for a person' },
    affected: 'Affected by',
    ranked: 'Priority changed. It also applies on the computer and to the Autopilot.',
    fixed: 'Dragging works in “My order”.',
    refused: {
      gone: 'This can no longer be reordered here.',
      changed: 'Something changed on the computer in the meantime. The priority stayed as it was.',
      failed: 'Priority not saved.'
    }
  },
  /** `short` steht im Knopf, `name` in der Auswahl. */
  sorts: {
    activity: { name: 'Last activity', short: 'Activity' },
    own: { name: 'My order', short: 'Own' },
    stack: { name: 'By structure', short: 'Structure' }
  },
  noBase: 'Target unknown',
  noneDone: 'Nothing done yet',
  foldAll: 'Collapse all',
  unfold: 'Expand again',
  row: {
    noNumber: 'No number',
    onto: (target: string): string => `on ${target}`,
    waits: {
      answer: 'Waiting for your answer',
      ci: 'Check failed',
      conflict: 'Resolve conflict',
      review: 'Ready for review',
      merge: 'Ready to accept'
    },
    chat: 'Chat is working',
    autopilot: { running: 'Autopilot working', queued: 'Waiting for Autopilot' },
    below: (count: number): string => `${count} below`,
    waitsBelow: (count: number): string => (count === 1 ? '1 below needs you' : `${count} below need you`),
    above: (title: string): string => `Under ${title}`
  },
  menu: {
    name: (title: string): string => `Actions: ${title}`,
    open: 'Open chat',
    begin: 'Start chat',
    takeBack: 'Take back from Autopilot'
  },
  openAt: { github: 'View on GitHub', 'azure-devops': 'View in Azure DevOps' },
  acceptAt: { github: 'Accept on GitHub', 'azure-devops': 'Accept in Azure DevOps' },
  family: { above: 'Above', below: 'Below' },
  order: {
    toTop: 'Move to top',
    choose: 'Put under …',
    nest: 'Put under',
    free: 'Take out',
    under: 'Put under',
    moved: 'Moved',
    fixed: 'Follows what builds on what. Drag in the other sort orders.',
    nested: (above) => `Now under “${above}”`,
    freed: 'Now on its own',
    undo: 'Undo',
    undone: 'Undone',
    refused: {
      gone: 'This work is no longer available.',
      within: 'It is already below it.',
      changed: 'The order has changed in the meantime.',
      failed: 'Order not saved.',
      forbidden: 'This device is not allowed to do that. Check its access on the computer.',
      uncertain: 'No answer from the computer. Check the order.'
    }
  },
  synced: 'Synced',
  built: ({ built, total }: { built: number; total: number }): string => `${built} of ${total} tickets built`,
  one: 'Work',
  sessions: 'Chats',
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
  fixConflict: (base: string | undefined): string => `Resolve the conflict with ${base ?? 'the target branch'}.`,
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
