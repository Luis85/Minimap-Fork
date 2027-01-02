import type { checkDurations as de } from '../de/check-durations'

export const checkDurations: typeof de = {
  period: 'Period',
  days: (days) => `${days} days`,
  runs: (runs, failed) => `${runs === 1 ? '1 run' : `${runs} runs`}, ${failed} failed`,
  typicalOf: (duration) => `typically ${duration}`,
  noTypical: 'never passed',
  last: 'Last',
  typical: 'Typical',
  longest: 'Longest',
  failed: 'Failed',
  none: 'None',
  slower: (commit) => `Slower since commit ${commit}`,
  history: 'History, oldest run first',
  commit: (commit) => `Commit ${commit}`,
  uncommitted: 'with uncommitted changes',
  states: {
    passed: 'passed',
    failed: 'failed',
    cancelled: 'cancelled',
    broken: 'no result'
  },
  openRun: 'Open run',
  cancelled: (count) => `${count} cancelled`,
  broken: (count) => `${count} without a result, for example because of the time limit`,
  apart: (runs) => `Not counted as duration: ${runs}.`,
  counted: 'Typical and longest only count passed runs.',
  parts: 'Where the time goes',
  empty: 'No check ran in this period.',
  unread: 'Durations unreadable.',
  retry: 'Try again'
}
