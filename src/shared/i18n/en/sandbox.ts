import type { SandboxMessages } from '../de/sandbox'

const notCreated = 'The sandbox project could not be created'

export const sandbox: SandboxMessages = {
  create: 'Sandbox project',
  creating: 'Creating sandbox project …',
  chip: 'Sandbox',
  unchanged: 'Unchanged',
  changes: (n) => (n === 1 ? '1 change' : `${n} changes`),
  changesUnknown: 'Changes unknown',
  name: (date, time) => `Sandbox · ${date} ${time}`,
  firstCommit: 'Create sandbox project',
  failed: {
    'no-git': `${notCreated}: Git is missing or too old.`,
    'no-space': `${notCreated}: The drive is full.`,
    denied: `${notCreated}: Write permission is missing.`,
    failed: `${notCreated}.`
  },
  quit: {
    button: 'Quit',
    remove: 'Delete',
    stopAndRemove: 'Stop and delete',
    keep: 'Keep …',
    stays: 'Stays',
    outside: 'Session running outside',
    sessions: (n) => (n === 1 ? '1 session running' : `${n} sessions running`),
    terminals: (n) => (n === 1 ? '1 terminal running' : `${n} terminals running`),
    worktrees: (n) => (n === 1 ? '1 worktree' : `${n} worktrees`),
    choiceOf: (name) => `What happens to “${name}”`,
    closing: 'Quitting Minimap',
    moving: 'Moving',
    notKept: (name) => `“${name}” could not be kept.`,
    keepReasons: {
      'not-sandbox': 'The folder is no longer a sandbox project.',
      'outside-root': 'The folder is no longer in the sandbox folder.',
      'foreign-writer': 'A session outside Minimap is running there.',
      running: 'A session is still running there or a window is open.',
      busy: 'A program is holding the folder.',
      exists: 'The chosen place already has a folder with this name.',
      'invalid-place': 'This place cannot be used.',
      'no-space': 'The drive is full.',
      denied: 'Write permission is missing.',
      failed: 'Moving failed.'
    }
  }
}
