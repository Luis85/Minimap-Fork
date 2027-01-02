import type { remoteLinks as german } from '../de/remote-links'

export const remoteLinks: typeof german = {
  title: 'Linked to',
  kinds: {
    ticket: 'Ticket',
    feature: 'Feature',
    epic: 'Epic',
    'pull-request': 'Pull request',
    branch: 'Branch',
    worktree: 'Worktree',
    'work-context': 'Work context'
  },
  groups: {
    ticket: 'Tickets',
    feature: 'Features',
    epic: 'Epics',
    'pull-request': 'Pull requests',
    branch: 'Branches',
    worktree: 'Worktrees',
    'work-context': 'Work contexts'
  },
  ofAgent: 'Linked',
  states: { done: 'Done', merged: 'Merged', closed: 'Closed', gone: 'No longer there' },
  gone: 'This link no longer leads anywhere.',
  /** Wer sie setzte. */
  byAgent: 'By the agent',
  /** Der Chat arbeitet an diesem Ticket; mit den anderen ist er bloß verknüpft. */
  working: 'Working on it',
  was: (id) => `formerly ${id}`,
  remove: (target) => `Remove the link to ${target}?`,
  /** Die Überschrift einer Frage nach mehreren; je Ziel folgt eine Zeile. */
  releaseMany: (count) => `Remove ${count} links?`,
  changeMany: (count) => `Change ${count} links?`,
  /** Je Zeile einer gemischten Frage: was mit diesem Ziel geschieht. */
  lines: {
    release: (target) => `Remove: ${target}`,
    replace: (old, target) => `Replace: ${old} with ${target}`,
    source: (target) => `Link instead of only reading: ${target}`
  },
  release: (target) => `Remove the link to ${target}`,
  source: (target) => `Link ${target} instead of only reading from it?`,
  replace: (old, target) => `Link ${target} instead of ${old}?`
}
