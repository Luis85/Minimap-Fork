import type { GitSyncMessages } from '../de/git-sync'

export const gitSync: GitSyncMessages = {
  fetch: 'Fetch',
  pull: 'Pull',
  push: 'Push',
  pullCount: (count) => (count > 0 ? `Pull (${count})` : 'Pull'),
  pushCount: (count) => (count > 0 ? `Push (${count})` : 'Push'),
  pushUpstream: 'Push (set upstream)',
  cancel: 'Cancel',
  dismiss: 'Dismiss notice',
  fetchedStand: (when) => `Fetched: ${when}`,
  neverFetched: 'never fetched',
  justNow: 'just now',
  terminalLabel: 'Git terminal',
  commitKept: 'Commit kept',
  pullSessions: {
    title: 'Pull?',
    action: 'Pull'
  },
  forcePush: {
    title: 'Push rejected',
    body: (upstream, behind) => {
      const target = upstream ?? 'The remote'
      const missing =
        behind > 0
          ? `${target} is ${behind === 1 ? '1 commit' : `${behind} commits`} ahead. `
          : `${target} has commits missing locally. `
      return `${missing}Force Push replaces the remote branch with your local branch (push --force-with-lease).`
    },
    action: 'Force Push'
  },
  remotePicker: {
    title: 'Choose remote for push',
    body: (branch) => `No upstream is set for “${branch}” yet. Which remote should it push to?`,
    label: 'Remote',
    action: 'Push'
  }
}
