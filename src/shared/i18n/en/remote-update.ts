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
  },
  chats: 'Chats',
  chat: {
    corrupt: (count: number) => `${count} damaged`,
    'unsupported-version': (count: number) => `${count} need a newer version of Minimap`,
    incomplete: (count: number) => `${count} incomplete at the end`,
    'two-versions': (count: number) => `${count} also continued in an older version`,
    'older-state': (count: number) => `${count} with details from an older version`,
    unsure: () => 'Older chats may be missing. Import them on the computer',
    'next-start': () => 'Older chats will be imported at the next start',
    'copy-left': () => 'Deleted, copy left in the old chat file',
    'receipts-lost': (count: number) => `${count} with damaged records, attachments work again`,
    'not-imported': () => 'Changes from an older version are still missing',
    'not-moved': () => 'Chats cannot be saved right now',
    'list-broken': () => 'Favorites and groups damaged, an older state applies'
  }
}
