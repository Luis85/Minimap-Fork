import type { Messages } from '../de'

export const agentCli: Messages['agentCli'] = {
  usage: 'Usage',
  commands: 'Commands',
  options: 'Options',
  none: 'none',
  input: 'Input',
  example: 'Example',
  level: 'Level',
  controlOnRequest: 'only given on request, in the terminal of "minimap serve" or in the window under "Grant access"',
  pendingBelowControl:
    'access requested: answer in the terminal of "minimap serve", run "minimap token grant --name <name>" or open the project in Minimap and answer there under "Grant access"',
  foreignFolder:
    'folder does not belong to the project of the token, a subfolder can be a project of its own too: leave out --folder (then the project of the token applies) or set the token of the other project as MINIMAP_CLIENT_TOKEN',
  foreignFolderInSession:
    'folder does not belong to the project of this session, a subfolder can be a project of its own too: leave out --folder (then the project of the session applies)',
  unnamed: 'invalid input, an option is unknown or does not fit, see --help',
  quoting:
    'As in a POSIX shell. In cmd.exe use " instead of \' outside and \\" instead of " inside, in Windows PowerShell 5.1 only \\" instead of " inside.',
  nullValue: 'A flag here takes only text, even the word null. Only the JSON input gives the value null.',
  fixed: {
    body: 'Whole input as one JSON object instead of the flags',
    json: 'Answer as one line of JSON with reason and version; without it the value, for some commands also as JSON',
    stream: 'Each item as one line of JSON, end with Ctrl+C',
    folder: 'Only in this folder; refused if the token belongs to another one (without it: folder of the token)',
    out: 'Image to this file, - for stdout',
    help: 'Help'
  },
  steps: [
    'Your own scripts call Minimap like this:',
    '  1. Create a token, it is shown only once:  minimap token create --folder <folder> --name <name>',
    '  2. Set the environment variable:           MINIMAP_CLIENT_TOKEN=<token>',
    '  3. Call:                                   minimap board show'
  ].join('\n'),
  serve: {
    help: 'Start Minimap without a window, end with Ctrl+C',
    ready: 'Core ready',
    running: 'Core already running; if it belongs to the app, it ends with it',
    busy: (reason) => `Core keeps running: ${reason}. Ctrl+C again ends it anyway`,
    folder: 'Open the environment in this folder, can be repeated',
    foldersClosed: 'Folders not opened: "--folder" only applies when the core starts',
    question: {
      title: 'Grant access?',
      client: 'Client',
      agent: 'Agent',
      id: 'ID',
      folder: 'Folder',
      level: 'Level',
      answers: { '15m': '15m', '1h': '1h', app: 'core', decline: 'no' },
      untilEnd: 'until the core ends',
      prompt: (terms, decline) => `Grant with: ${terms.join(', ')}. Decline with: ${decline}`,
      unclear: 'Nothing granted',
      early: 'Line began before the question and does not count, please type it again',
      closed: 'Request no longer open',
      ended: 'Input ended, requests stay open',
      granted: 'Access granted',
      declined: 'Access declined',
      gone: 'Request no longer open, nothing changed',
      'not-recorded': 'Nothing granted, journal of access grants cannot be written',
      'access-higher': 'More is already allowed, nothing changed',
      'access-off': 'Access is set to "Off" in the settings, nothing changed'
    }
  },
  stop: {
    help: 'End the core started with "minimap serve", if nothing holds it',
    done: 'Core ended'
  },
  token: {
    help: 'Create, list and revoke client tokens for other programs and grant their access again',
    note: [
      'Only in a terminal. Access is always "see" and lasts until the core ends; after that "grant" gives it again.',
      '"control", for example for new tickets, is only given on request: the first call asks for it, then answer in the terminal of "minimap serve" or open the project in Minimap and answer under "Grant access".',
      'After a restart this request also holds up "see" until it is answered.',
      '--folder is the folder of the project itself; a subfolder counts as a project of its own.',
      'A name may occur more than once; then --client=<id> instead of --name says which token is meant. "list" shows the id.'
    ].join('\n'),
    created: 'Client token created',
    revoked: 'Client token revoked',
    granted: 'Access granted until the core ends',
    lost: (client: string) => `Token not printed, revoke it with: minimap token revoke --client=${client}`,
    again: (client: string) => `Try again: minimap token revoke --client=${client}`,
    levels: { off: 'Off', view: 'View', see: 'See', control: 'Control' }
  },
  coreWindow: { open: 'window open', none: 'no window' },
  causes: {
    'claude-not-started': 'Claude Code does not start',
    'claude-no-answer': 'Claude Code does not respond',
    'claude-unreadable': 'cannot read the answer from Claude Code',
    'sessions-unknown': 'cannot determine the sessions'
  },
  reasons: {
    'access-pending':
      'access requested: answer in the terminal of "minimap serve" or open the project in Minimap and answer there under "Grant access"',
    'access-expired':
      'access expired: answer in the terminal of "minimap serve" or open the project in Minimap and answer there under "Grant access"; if nothing is there, call again',
    'no-caller':
      'unknown caller: create a token with "minimap token create --folder <folder> --name <name>", set it as MINIMAP_CLIENT_TOKEN, then call again',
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
    'session-token': 'not possible in a Minimap session',
    'level-too-high':
      '"control" only on request: a call that needs it asks for it, then answer in the terminal of "minimap serve" or open the project in Minimap and answer there under "Grant access"',
    'access-higher': 'more is already allowed, nothing changed',
    'access-off': 'access is set to "Off" in the settings, nothing changed',
    'request-higher':
      'an open request asks for more, nothing changed: answer in the terminal of "minimap serve" or open the project in Minimap and answer there under "Grant access"',
    'folder-not-found': 'folder not found',
    'ambiguous-name': 'several client tokens have this name, use an id instead of --name: --client=<id>',
    'not-loaded': 'client tokens not read',
    'write-failed': 'not saved',
    'revoke-not-saved': 'revoked but not saved: after a restart the client token is valid again'
  }
}
