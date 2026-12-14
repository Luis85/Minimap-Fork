import type { gitActions as German } from '../de/git-actions'

export const gitActions: typeof German = {
  unknownOccupancy: 'Git action stopped. Could not check who is using the working folder. Please try again.',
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
    uncertain: 'Outcome uncertain. Check the current state before retrying.',
    cancelled: 'Cancelled'
  },
  sessionsWorking: (count: number) =>
    count === 1 ? '1 session is working in this folder' : `${count} sessions are working in this folder`
}
