export const prChecks = {
  title: 'Local workflow checks',
  required: 'Required',
  optional: 'Optional',
  ready: 'All required checks passed',
  pending: 'Required checks pending',
  none: 'No required checks',
  unreadable: 'Ticket unreadable',
  local: {
    title: 'Checks on this computer',
    allPassed: 'All required checks passed',
    progress: (done: number, all: number) => `${done} of ${all} required checks passed`,
    optionalOnly: 'No required checks',
    missing: (names: string) => `Still missing: ${names}`,
    unreadable: 'Checks unreadable',
    commit: (hash: string) => `Commit ${hash}`,
    older: (hash: string) => `Commit ${hash}, not the latest`,
    states: {
      passed: 'Passed',
      failed: 'Failed',
      running: 'Running',
      held: 'Waiting',
      approval: 'Waiting for approval',
      cancelled: 'Cancelled',
      broken: 'No result',
      stale: 'Outdated',
      missing: 'Not run',
      'not-run': 'Not run',
      unavailable: 'Unreadable'
    },
    because: {
      commit: 'There is no result for the latest commit yet.',
      definition: 'It ran in a different version than the one in the target branch.',
      uncommitted: 'There were uncommitted changes during the run.'
    },
    approval: 'You have not approved this version on this computer yet.',
    absent: 'It has not run for this pull request yet.',
    cut: 'Beginning cut off',
    noOutput: 'No output',
    notRead: 'Result unreadable. The run is in a folder that is not open right now, or it is older than 90 days.',
    review: 'Review',
    openCheck: 'Open check',
    openRun: 'Open run',
    durations: 'Durations'
  },
  states: {
    missing: 'Missing',
    running: 'Running',
    failed: 'Failed',
    cancelled: 'Cancelled',
    stale: 'Outdated',
    passed: 'Passed',
    unavailable: 'Unavailable',
    skipped: 'Skipped',
    'not-applicable': 'Not applicable',
    unknown: 'Unknown'
  }
}
