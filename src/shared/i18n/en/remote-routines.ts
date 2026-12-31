export const routines = {
  title: 'Routines',
  create: 'Create routine',
  empty: 'No routines in this project yet.',
  name: 'Name',
  trigger: 'Start',
  time: 'Computer time',
  agent: 'Agent',
  defaultAgent: 'No agent profile',
  missing: 'Profile unavailable',
  prompt: 'Prompt',
  input: 'Input (optional)',
  run: 'Run now',
  log: 'Last ten runs',
  pause: 'Pause',
  resume: 'Enable',
  paused: 'Paused',
  confirm: 'Remove routine and all its results?',
  edit: 'Edit',
  note: 'The computer runs the prompt with Claude while Minimap and the project are open. Each run starts without history, files or tools. Automatic runs may incur charges.',
  event: 'The prompt also receives the feature or epic ID or the relative ticket path.',
  triggers: {
    manual: 'Manual',
    daily: 'Daily',
    'ticket.created': 'Ticket created',
    'feature.completed': 'Feature completed',
    'epic.completed': 'Epic completed'
  },
  revision: 'Revision',
  status: {
    storage: 'Result not saved. Recreate this routine.',
    running: 'Running …',
    done: 'Completed',
    blocked: 'Check account, input or agent',
    failed: 'Failed or unusable response',
    interrupted: 'Interrupted'
  },
  problem: {
    unavailable: 'Project or connection unavailable.',
    conflict: 'Routine changed or still active. Please reload.',
    invalid: 'Remove sensitive information and try again.',
    storage: 'Could not read or save the log.',
    limit: 'Each project supports up to 20 routines.'
  }
}
