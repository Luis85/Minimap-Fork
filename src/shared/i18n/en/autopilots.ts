import type { AutopilotTexts } from '../de/autopilots'

export const autopilots: AutopilotTexts = {
  title: 'Autopilots',
  own: 'Own workflow',
  setUp: 'Set up',
  setUpNamed: (name) => `Set up ${name}`,
  setUpTitle: 'Set up autopilot',
  templates: 'Templates',
  name: 'Name',
  startsWith: 'Starts on',
  workflow: 'Workflow',
  choose: 'Choose',
  rights: 'May do without asking',
  doneWhen: 'Done when',
  on: 'On',
  off: 'Off',
  enable: 'Switch on',
  save: 'Save',
  remove: 'Remove',
  parallel: 'At the same time',
  cancel: 'Cancel',
  tickets: 'Ticket autopilot',
  states: { waiting: 'waiting', running: 'running', 'needs-you': 'needs you', paused: 'paused', off: 'off' },
  paused: {
    version: 'new version',
    rights: 'different rights',
    'event-inputs': 'input missing',
    'unwatched-path': 'path not watched',
    sensitive: 'confidential value in the event',
    loop: 'started too often',
    backlog: 'too many events',
    unattended: 'agent cannot start unattended',
    check: 'cannot start'
  },
  started: (when) => `started ${when}`,
  finished: (when) => `finished ${when}`,
  stopped: (when) => `ended ${when}`,
  missing: (fields) => `No value from the event: ${fields}`,
  nameTaken: 'Name already taken',
  nameInvalid: 'Name not possible',
  draftChanged: 'The draft has unpublished changes',
  rightsChanged: 'The rights have changed',
  loop: 'The workflow could trigger itself',
  failed: 'Not saved',
  agent: {
    'read-only': 'Read files and history',
    workspace: 'Change files in the working folder',
    full: 'Change files and run commands, without limits'
  },
  does: {
    command: (target) => `Run command: ${target}`,
    script: (target) => `Run script: ${target}`,
    file: (target) => `Edit file: ${target}`,
    ticket: (target) => `Change ticket: ${target}`,
    message: (target) => `Send message: ${target}`,
    workflow: (target) => `Start workflow: ${target}`,
    http: (target) => `Send data: ${target}`,
    git: (target) => `Git: ${target}`,
    human: () => 'Ask you for a decision',
    wait: (target) => `Wait for ${target}`,
    secret: (target) => `Use secret: ${target}`,
    connection: (target) => `Connect to ${target}`
  },
  github: {
    refresh: 'Sync with GitHub',
    now: 'just read',
    at: (when) => `read ${when}`,
    reasons: {
      offline: 'offline',
      'signed-out': 'not signed in',
      'rate-limit': 'rate limit reached',
      'no-repository': 'no repository',
      unavailable: 'unreachable'
    }
  }
}
