import type { remoteChecks as german } from '../de/remote-checks'

/** Die Checks eines Projekts auf der Handyseite (Teil von `remote.ts`, checks/14). */
export const remoteChecks: typeof german = {
  title: 'Checks',
  empty: 'No checks yet',
  emptyText: 'A check tests your pull requests on your computer.',
  unread: 'Checks not available. Is the “Checks” extension on at your computer?',
  broken: 'Invalid file',
  waits: 'Waiting for you',
  pulls: 'Run on pull requests',
  manual: 'By hand only',
  missing: 'Not approved',
  changed: 'Changed, not approved',
  paused: 'Automatic start paused',
  never: 'Not run yet',
  develop: 'Develop a check with an agent',
  developText:
    'Let’s develop a check for our pull requests. First ask me what it should test. I grant access and approval on my phone under “Settings”, “Checks”.',
  change: 'Change with an agent',
  changeText: (title, name) =>
    `Change the check “${title}” (${name}) together with me. First ask me what should be different.`,
  run: 'Run now',
  review: 'Review content',
  typical: (duration) => `Usually ${duration} in the last 30 days`,
  atPulls: 'On pull requests',
  automatic: 'Start automatically',
  required: 'Required. The check’s file says so; your agent can change it.',
  optional: 'Not required. The check’s file says so; your agent can change it.',
  startsOn: 'Starts on',
  starts: {
    'pull-requests.opened': 'New pull request',
    'pull-requests.commit-pushed': 'New commit',
    'pull-requests.ready-for-review': 'Ready for review'
  },
  newCommit: 'A new commit ends the run on the older one.',
  pickFirst: 'Choose when it starts.',
  approveFirst: 'Approve its content first.',
  switchAgain: 'It does not start automatically right now. Switch it on again.',
  switchOn: (starts: readonly string[]): string =>
    `Start automatically on: ${starts.join(', ')}? The check then runs on your computer without asking you, as long as its content is approved.`,
  switchOnYes: 'Yes, switch on',
  approval: 'Approval',
  approvals: {
    granted: 'Approved for this content',
    missing: 'Not approved yet',
    changed: 'The content has changed since the last run.',
    unavailable: 'Cannot be read right now'
  },
  judge: {
    waits: 'Waiting for your check',
    title: 'What to check',
    pull: (number: string): string => `Pull request #${number}`,
    commit: (hash: string): string => `Commit ${hash}`,
    where: 'You can decide under “Settings”, “Checks”.',
    note: 'Note (optional)',
    passed: 'Passed',
    failed: 'Failed',
    ask: (passed: boolean): string =>
      `Record as “${passed ? 'Passed' : 'Failed'}”? The result of this run is final after that.`
  },
  document: {
    row: 'Document to read',
    where: 'You can read and accept it at each piece of work under “Checks”.',
    at: (hash: string): string => `As of ${hash}`,
    accept: 'Accept',
    decline: 'Decline',
    accepted: 'Accepted as of this commit',
    declined: 'Declined as of this commit',
    again: 'Decide again',
    lacks: {
      gone: 'This check no longer exists.',
      missing: 'This commit has no such document, or it is not on the computer yet.',
      large: 'The document is too long to be shown whole here.'
    }
  },
  /** Offene Gruppen: Das Projekt nennt sie, jede Arbeit füllt sie (checks/25). */
  groups: {
    title: 'Groups to fill',
    row: 'Filled at every work item',
    must: 'Required',
    add: 'Add group',
    edit: 'Edit group',
    intro: 'The group stands empty at every work item. Its checks are added there.',
    name: 'Title',
    example: 'Acceptance criteria',
    missing: 'The title is missing.',
    required: 'Required before applying',
    blocks: 'While a required group is empty, no work can be applied.',
    saved: (title: string): string =>
      `“${title}” saved. It applies on this computer at once, for others once the file is in the target branch.`,
    refused: {
      gone: 'This group no longer exists.',
      changed: 'The group has changed meanwhile. Open it again.',
      exists: 'A check already has this title.',
      failed: 'Not saved.',
      right: 'This device may not do that. Check its permission on the computer.',
      uncertain: 'No answer from the computer. Check the list before you try again.'
    }
  },
  revoke: 'Withdraw',
  runs: 'Recent runs',
  alreadyApproved: 'This content is already approved.',
  problems: {
    gone: 'This check no longer exists.',
    changed: 'The check has changed. Look at the new version.',
    denied: 'The content is not approved.',
    incomplete: 'Some content is missing here. Approve at your computer.',
    right: 'Device not enabled',
    failed: 'That did not work. Try again.',
    unconfirmed: 'Your computer did not confirm it. Check whether it took effect.'
  },
  access: {
    asks: {
      view: (name) => `${name} wants to read your view`,
      see: (name) => `${name} wants to read the project`,
      control: (name) => `${name} wants to edit checks`
    },
    decide: 'Grant or decline access',
    title: (name) => `Access for ${name}`,
    intro: (name, project) => `${name} asks for access to ${project}.`,
    may: (name) => `${name} may then`,
    rights: {
      view: ['see what is open in Minimap right now'],
      see: ['read the checks, runs, sessions and tickets of this project'],
      control: [
        'create, change and remove checks',
        'start and cancel approved checks',
        'also steer sessions and change tickets and workflows in this project'
      ]
    },
    term: 'Access ends after one hour.',
    stays: 'This stays with you',
    yours: ['Approving content', 'Switching on checks for pull requests'],
    grant: 'Grant access',
    confirm: (name) => `Grant ${name} access for one hour?`,
    confirmYes: 'Yes, grant',
    granted: 'Access granted.',
    declined: 'Access declined.',
    gone: 'This request is no longer open.'
  }
}
