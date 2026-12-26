import type { remoteUpdateText as german } from '../de/remote-update'

export const remoteUpdateText: typeof german = {
  /** Die offene Seite ist älter als die des Rechners (remote-control/123). */
  newer: 'New version of this page',
  loses: 'Selected attachments will be lost',
  reload: 'Reload',
  last: 'Last update',
  failed: 'Failed',
  running: 'Current version',
  held: 'Updates on hold',
  reason: {
    branch: 'Worktree is on another branch',
    changes: 'Local changes in the worktree',
    commits: 'Own commits in the worktree',
    rewritten: 'Branch was rewritten',
    dependencies: 'Install new dependencies',
    paused: 'Turned off on the computer',
    backup: 'Chats could not be backed up'
  }
}
