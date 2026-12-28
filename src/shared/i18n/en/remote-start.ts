import type { remoteStarting as german } from '../de/remote-start'

export const remoteStarting: typeof german = {
  label: 'Session start',
  steps: {
    checking: 'Checking the request',
    fetching: 'Fetching the branch',
    folder: 'Creating the working folder',
    preparing: 'Preparing the working folder',
    agent: 'Starting the agent'
  },
  state: { waiting: 'waiting', running: 'running', done: 'done', failed: 'failed' },
  stopping: 'Cancelling',
  slow: 'This is taking longer than usual. You can leave this view.',
  busy: 'Another chat is starting. Send again after that.'
}
