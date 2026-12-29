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
  nullValue: 'A flag here takes only text, even the word null. Only the JSON input gives the value null.',
  fixed: {
    body: 'Whole input as one JSON object instead of the flags',
    json: 'Answer as one line of JSON',
    stream: 'Each item as one line of JSON, end with Ctrl+C',
    folder: 'Folder of the call (default: working folder)',
    out: 'Image to this file, - for stdout',
    help: 'Help'
  },
  serve: {
    serviceEnding: (reason?: string) => (reason ? 'Stopping service (' + reason + ')' : 'Stopping service'),
    logout: (reason: string) => 'Minimap is delaying sign-out – ' + reason,
    logoutDetail: 'Quitting interrupts running work. Unsaved changes will be lost.',
    keep: 'Keep working',
    quit: 'Quit Minimap',
    waiting: 'Extensions from user data are waiting. Open Minimap and trust them in the window.',
    help: 'Start Minimap without a window, end with Ctrl+C',
    ready: 'Core ready',
    running: 'Core already running',
    busy: (reason) => `Core keeps running: ${reason}. Ctrl+C again ends it anyway`,
    folder: 'Open the environment in this folder, can be repeated',
    remoteFlag: 'Turn on Remote Control while this terminal is open; without "--folder" with the projects open last',
    /** `minimap serve` ohne `--remote`, aber mit dem Schalter der App (remote-control/369). */
    remoteWithApp:
      'Remote Control is on: "Enable when Minimap starts" is selected in the app. Turn it off in Minimap under Remote Control',
    pairFlag: 'With “--remote”: show a pairing code right away',
    folderOpen: 'Folder already open',
    folderClosed: 'Folder not opened, "--folder" only applies when the core starts',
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
    },
    remote: {
      commands: {
        pair: 'pair',
        on: 'on',
        off: 'off',
        show: 'devices',
        allow: 'allow',
        forbid: 'forbid',
        remove: 'remove',
        'take-back': 'revoke',
        help: 'help'
      },
      rights: { answer: 'answer', start: 'start' },
      rightNames: { answer: 'answer approvals', start: 'start sessions' },
      always: 'read and send messages',
      help: (names: Record<string, string>, rights: Record<string, string>) =>
        `Commands: ${names['pair']}, ${names['show']}, ${names['on']}, ${names['off']}, ${names['allow']} or ${names['forbid']} <number> <${rights['answer']}|${rights['start']}>, ${names['remove']} <number>, ${names['take-back']} <number>, ${names['help']}`,
      devices: 'Devices',
      none: 'No device paired',
      unnamed: 'Device',
      paired: 'Device paired',
      address: 'Address',
      code: 'Code',
      fingerprint: 'Certificate · SHA-256',
      lasts: 'valid for 30 minutes, for one device',
      unclear: 'Nothing changed',
      off: 'Remote Control is off, turn it on again with',
      alsoOn: 'Also turned on in the app',
      unanswered: 'After that, nobody can answer requests',
      left: 'Permissions still in effect',
      leftRemoved: 'removed device',
      problems: {
        gone: 'No device with this number, nothing changed',
        closed: 'Remote Control is off, nothing changed',
        failed: 'Remote Control not turned on',
        'not-granted': 'Not saved, right not granted',
        'not-saved': 'Revoked but not saved: it applies again after a restart'
      }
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
      'After a restart this request also holds up "see" until it is answered.'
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
    'human-only': 'for the human only, in the Minimap window',
    'out-failed': 'image not written',
    'app-not-running': 'Minimap is not running, start it with "minimap serve"',
    'app-not-found': 'app program not found',
    'linux-root': 'Start Minimap on Linux as a regular user, not as root',
    'start-failed': 'core not started',
    'start-timeout': 'core not ready in time',
    'core-ended': 'core ended unexpectedly',
    'core-running': 'core already running, "--remote" only applies when it starts: turn on Remote Control in Minimap',
    'remote-unavailable': 'this version cannot share Remote Control from the terminal yet',
    'remote-failed': 'Remote Control not shared',
    'listen-failed': 'local door not opened',
    'access-list-failed': 'local door not protected',
    'file-failed': 'local door file not written',
    'session-running': 'a session is running',
    'program-running': 'a program is running in a terminal',
    'work-running': 'an extension or a workflow is still working',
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
    'ambiguous-name': 'several client tokens have this name, add --folder or --client=<id>',
    'not-loaded': 'client tokens not read',
    'write-failed': 'not saved',
    'not-recorded': 'Nothing granted, journal of access grants cannot be written',
    'revoke-not-saved': 'revoked but not saved: after a restart the client token is valid again'
  }
}
