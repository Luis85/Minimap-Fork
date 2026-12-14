import type { gitActions as German } from '../de/git-actions'

export const gitActions: typeof German = {
  reasons: {
    refused: 'Refused',
    busy: 'Already running',
    missing: 'No Git',
    worktree: 'Main folder only',
    failed: 'Failed',
    rejected: 'Push rejected',
    conflict: 'Conflicts',
    diverged: 'Diverged',
    'no-upstream': 'No upstream',
    'not-merged': 'Not merged',
    'local-changes': 'Changes in the way',
    cancelled: 'Cancelled'
  },
  sessionsWorking: (count: number) =>
    count === 1 ? '1 session is working in this folder' : `${count} sessions are working in this folder`
}
