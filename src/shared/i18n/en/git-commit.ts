import type { gitCommit as German } from '../de/git-commit'

export const gitCommit: typeof German = {
  stage: 'Stage',
  unstage: 'Unstage',
  stageAll: 'Stage all',
  unstageAll: 'Unstage all',
  field: 'Commit',
  message: 'Message',
  messageLabel: 'Commit message',
  commit: (staged) => (staged > 0 ? `Commit (${staged})` : 'Commit'),
  more: 'More commit actions',
  menu: {
    commit: 'Commit',
    commitPush: 'Commit & Push',
    amend: 'Amend last commit'
  },
  steps: {
    stage: 'Stage',
    unstage: 'Unstage',
    commit: 'Commit',
    amend: 'Amend',
    push: 'Push after commit'
  },
  failure: (step, reason) => `${step}: ${reason}`,
  refused: 'Review the changes again. For hooks, required signing or an ongoing integration, commit in the terminal.',
  unavailable: 'No verified selection. Commit in the terminal.',
  limits: 'Push separately after committing. Use the terminal to amend the last commit.'
}
