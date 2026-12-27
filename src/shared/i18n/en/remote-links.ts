import type { remoteLinks as german } from '../de/remote-links'

export const remoteLinks: typeof german = {
  title: 'Linked to',
  kinds: { ticket: 'Ticket', feature: 'Feature', epic: 'Epic', 'pull-request': 'Pull request' },
  states: { done: 'Done', merged: 'Merged', closed: 'Closed', gone: 'No longer there' },
  gone: 'This link no longer leads anywhere.',
  /** Wer sie setzte. */
  byAgent: 'By the agent',
  was: (id) => `formerly ${id}`,
  remove: (target) => `Remove the link to ${target}?`,
  release: (target) => `Remove the link to ${target}`,
  replace: (old, target) => `Link ${target} instead of ${old}?`
}
