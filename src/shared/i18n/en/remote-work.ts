import type { remoteWork as german } from '../de/remote-work'

export const remoteWork: typeof german = {
  create: 'Create PR',
  open: (number) => `Open PR #${number}`,
  files: (count) => (count === 1 ? '1 changed file' : `${count} changed files`),
  more: (count) => `${count} more`,
  problem: {
    main: 'The chat works in the main folder.',
    shared: 'Another chat has worked in this worktree too.',
    gone: 'Chat not reachable right now.',
    empty: 'No changes.',
    branch: 'No branch of its own from the main branch found. Check on the computer.',
    foreign: 'The branch contains commits from before this chat. Check on the computer.',
    changed: 'Changes or destination are no longer the same.'
  }
}
