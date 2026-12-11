import type { AutopilotMessages } from '../de/autopilot'

export const autopilot: AutopilotMessages = {
  name: 'Autopilot',
  off: 'off',
  on: 'on',
  paused: 'paused',
  pausedReason: (count: number) => `${count} starts failed`,
  running: (running: number, concurrency: number) => `${running} of ${concurrency} running`,
  inColumn: (count: number, column: string) => `${count} in ${column}`,
  columnEmpty: (column: string) => `${column} empty`,
  noColumn: {
    'no-target': 'no target column',
    'no-fallback': 'no trigger column'
  },
  tabs: {
    tickets: 'Tickets',
    settings: 'Settings'
  },
  tickets: {
    stuck: 'Stuck',
    working: 'In progress',
    next: (column: string) => `Next from ${column}`,
    blocked: 'Blocked',
    recent: 'Recent runs',
    span: (start: string, end: string) => `${start}–${end}`,
    none: 'None.',
    starting: 'starting',
    fresh: 'just now',
    worktreeMissing: 'Worktree missing',
    output: 'Output',
    retry: 'Start again',
    retrying: 'Starting …',
    refused: {
      starting: 'already starting',
      'no-window': 'no window open',
      working: 'session working'
    },
    open: 'Open',
    bug: 'Bug',
    blockedBy: (blockers: string) => `blocked by ${blockers}`
  },
  settings: {
    pick: 'Pick up',
    column: 'From column',
    concurrency: 'At once',
    features: 'Features',
    all: 'All',
    picked: 'Selected',
    search: 'Search features',
    pickedCount: (count: number) => `${count} selected`,
    epic: 'Epic',
    noEpic: 'No epic',
    noMatch: 'No feature matches.',
    templates: 'Templates',
    task: 'Task',
    bug: 'Bug',
    session: 'Session',
    model: 'Model',
    effort: 'Effort',
    permissionMode: 'Permission mode',
    standard: 'Default',
    targetRefused: {
      stays: (column: string) => `stays in ${column}`,
      before: (column: string) => `target left of ${column}`
    }
  },
  actions: {
    switchOn: 'Turn on',
    switchOff: 'Turn off',
    resume: 'Resume',
    close: 'Close',
    discard: 'Discard',
    apply: 'Apply'
  },
  failed: (error: string) => `That did not work: ${error}`
}
