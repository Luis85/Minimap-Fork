import type { gitDiscard as German } from '../de/git-discard'

export const gitDiscard: typeof German = {
  button: 'Discard …',
  buttonAll: 'Discard all …',
  titleOne: (name) => `Discard ${name}?`,
  titleMany: (count) => `Discard ${count} changes?`,
  files: 'Files',
  untrackedLabel: 'Untracked',
  untrackedCount: (count) => (count === 1 ? '1 file will be deleted' : `${count} files will be deleted`),
  sessionsLabel: 'Sessions in this folder',
  sessionsNamed: (sentence, names) => `${sentence}: ${names}`,
  unnamedSession: 'Untitled session',
  action: 'Discard',
  running: 'Discarding …',
  outcome: (word) => `Discard: ${word}`
}
