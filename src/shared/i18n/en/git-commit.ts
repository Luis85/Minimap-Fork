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
  amendPushed: {
    title: 'Change a pushed commit?',
    body: (commit) =>
      `${commit ? `“${commit}” is` : 'The last commit is'} already on the remote. Afterwards, push only works as “Force Push”.`,
    action: 'Change commit'
  }
}
