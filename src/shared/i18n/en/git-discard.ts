import type { gitDiscard as German } from '../de/git-discard'

export const gitDiscard: typeof German = {
  button: 'Discard …',
  buttonAll: 'Discard all …',
  titleOne: (name) => `Discard ${name}?`,
  titleMany: (count) => `Discard ${count} changes?`,
  files: 'Files',
  untrackedLabel: 'Untracked',
  untrackedBlocked:
    'Discard unavailable. The selection includes untracked files that Minimap cannot safely delete. Select only tracked files.',
  sessionsLabel: 'Sessions in this folder',
  sessionsNamed: (sentence, names) => `${sentence}: ${names}`,
  unnamedSession: 'Untitled session',
  action: 'Discard',
  running: 'Discarding …',
  outcome: (word) => `Discard: ${word}`
}
