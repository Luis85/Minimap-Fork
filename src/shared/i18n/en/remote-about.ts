import type { remoteAbout as german } from '../de/remote-about'

export const remoteAbout: typeof german = {
  title: 'More about this chat',
  quota: 'Quota',
  noQuota: 'No quota is known for this account.',
  localQuota: 'The model runs on the computer, without a quota.',
  stale: 'Not updated',
  limit: 'Limit reached',
  limitUntil: (time) => `Limit reached until ${time}`,
  context: 'Context',
  ofTokens: (used, limit) => `${used} of ${limit} tokens`,
  usage: 'Usage',
  tokens: 'Tokens',
  inOut: (input, output) => `${input} in · ${output} out`,
  cost: 'Cost',
  runs: 'Tasks',
  time: 'Run time',
  setup: 'Setup',
  access: 'Access',
  place: 'Location',
  project: 'Project',
  folder: 'Folder',
  folders: { main: 'Main folder', worktree: 'Own worktree' },
  unknown: 'unknown'
}
