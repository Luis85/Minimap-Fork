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
  forceUnavailable:
    'Force Push is disabled because the target may change. Check the branch and remote in the terminal.',
  remotePicker: {
    title: 'Choose remote for push',
    body: (branch) => `No upstream is set for “${branch}” yet. Which remote should it push to?`,
    label: 'Remote',
    action: 'Push'
  }
}
