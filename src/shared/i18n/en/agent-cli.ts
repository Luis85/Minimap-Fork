import type { Messages } from '../de'

export const agentCli: Messages['agentCli'] = {
  usage: 'Usage',
  commands: 'Commands',
  options: 'Options',
  none: 'none',
  input: 'Input',
  example: 'Example',
  quoting:
    'As in a POSIX shell. In cmd.exe use " instead of \' outside and \\" instead of " inside, in Windows PowerShell 5.1 only \\" instead of " inside.',
  fixed: {
    body: 'Whole input as one JSON object instead of the flags',
    json: 'Answer as one line of JSON',
    stream: 'Each item as one line of JSON, end with Ctrl+C',
    folder: 'Folder of the call (default: working folder)',
    out: 'Image to this file, - for stdout',
    help: 'Help'
  },
  serve: {
    help: 'Start Minimap without a window, end with Ctrl+C',
    ready: 'Core ready',
    running: 'Core already running',
    busy: 'Something is still running, the core keeps running'
  },
  coreWindow: { open: 'window open', none: 'no window' },
  reasons: {
    'out-failed': 'image not written',
    'app-not-running': 'Minimap is not running, start it with "minimap serve"',
    'app-not-found': 'app program not found',
    'start-failed': 'core not started',
    'start-timeout': 'core not ready in time',
    'core-ended': 'core ended unexpectedly',
    'listen-failed': 'local door not opened',
    'access-list-failed': 'local door not protected',
    'file-failed': 'local door file not written'
  }
}
