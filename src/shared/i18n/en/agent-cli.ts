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
    busy: (reason) => `Core keeps running: ${reason}. Ctrl+C again ends it anyway`
  },
  stop: {
    help: 'End the core started with "minimap serve", if nothing holds it',
    done: 'Core ended'
  },
  coreWindow: { open: 'window open', none: 'no window' },
  causes: {
    'claude-not-started': 'Claude Code does not start',
    'claude-no-answer': 'Claude Code does not respond',
    'claude-unreadable': 'cannot read the answer from Claude Code',
    'sessions-unknown': 'cannot determine the sessions'
  },
  reasons: {
    'out-failed': 'image not written',
    'app-not-running': 'Minimap is not running, start it with "minimap serve"',
    'app-not-found': 'app program not found',
    'start-failed': 'core not started',
    'start-timeout': 'core not ready in time',
    'core-ended': 'core ended unexpectedly',
    'listen-failed': 'local door not opened',
    'access-list-failed': 'local door not protected',
    'file-failed': 'local door file not written',
    'session-running': 'a session is running',
    'program-running': 'a program is running in a terminal',
    'work-running': 'an extension is still working',
    'unsaved-changes': 'unsaved changes',
    'not-checked': 'cannot tell whether something is still running',
    'window-open': 'a window is open',
    'start-pending': 'core still starting',
    'not-served': 'core not started with "minimap serve", quit it in the app',
    'stop-timeout': 'core not ended yet',
    'no-terminal': 'only possible in a terminal',
    'session-token': 'not possible in a Minimap session'
  }
}
