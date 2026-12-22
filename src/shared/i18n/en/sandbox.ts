import type { SandboxMessages } from '../de/sandbox'

const notCreated = 'The sandbox project could not be created'

export const sandbox: SandboxMessages = {
  create: 'Sandbox project',
  creating: 'Creating sandbox project …',
  name: (date, time) => `Sandbox · ${date} ${time}`,
  firstCommit: 'Create sandbox project',
  failed: {
    'no-git': `${notCreated}: Git is missing or too old.`,
    'no-space': `${notCreated}: The drive is full.`,
    denied: `${notCreated}: Write permission is missing.`,
    failed: `${notCreated}.`
  }
}
