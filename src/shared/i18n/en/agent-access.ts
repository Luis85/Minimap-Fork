import type { Messages } from '../de'

export const agentAccess: Messages['agentAccess'] = {
  levels: { view: 'View', see: 'See', control: 'Control' },
  doing: {
    view: (name) => `${name} is reading`,
    see: (name) => `${name} is watching`,
    control: (name) => `${name} is in control`
  },
  more: (count) => `+${count}`,
  asking: (name) => `${name} is asking`,
  askingMany: (count) => `${count} requests`,
  request: {
    title: 'Grant access',
    caller: 'Caller',
    folder: 'Folder',
    requested: 'Requested',
    level: 'Level',
    term: 'For',
    grant: 'Grant',
    decline: 'Decline',
    ofCount: (index, count) => `${index} of ${count}`
  },
  suggestion: {
    wants: (name, target) => `${name} wants to open: ${target}`,
    ticket: 'Ticket',
    open: 'Open',
    dismiss: 'Dismiss'
  },
  terms: { '15m': '15 min', '1h': '1 hour', app: 'Until quit' },
  left: (minutes) => (minutes >= 60 ? `${Math.round(minutes / 60)} h left` : `${minutes} min left`),
  untilQuit: 'until quit',
  preGranted: 'granted in advance',
  notRecorded: 'Not granted: the journal of access grants cannot be written.',
  notSaved: 'Not granted: the settings cannot be saved.',
  list: {
    title: 'Access',
    end: 'End',
    endAll: 'End all',
    none: 'No access',
    settings: 'Settings'
  },
  settings: {
    section: 'Access',
    active: 'Active',
    pregrant: 'Granted in advance',
    agents: 'Minimap agents',
    clients: 'Clients',
    off: 'Off',
    none: 'No agents or clients'
  },
  journal: {
    section: 'Journal',
    loading: 'Reading the journal',
    none: 'No entries yet',
    older: 'Show older',
    unreadable: 'The journal of access grants cannot be read.',
    damaged: (count) => (count === 1 ? '1 line cannot be read.' : `${count} lines cannot be read.`),
    newer: 'A newer version of Minimap wrote here; its entries are missing.',
    pending: (count) =>
      count === 1
        ? '1 entry cannot be written to the journal yet.'
        : `${count} entries cannot be written to the journal yet.`,
    loaded: (count) => (count === 1 ? '1 older entry loaded' : `${count} older entries loaded`),
    device: (id) => `Device ${id}`,
    certificate: (fingerprint) => `Certificate ${fingerprint}`,
    deviceRights: { control: 'Approvals and terminal input', start: 'Start sessions' },
    did: {
      began: 'Journal started',
      resumed: 'Compared again after a newer version of Minimap',
      granted: (level) => `“${level}” granted`,
      raised: (level, before) => `raised from “${before}” to “${level}”`,
      lowered: (level, before) => `lowered from “${before}” to “${level}”`,
      ended: (level) => `“${level}” ended`,
      blocked: 'set to “Off”',
      unblocked: '“Off” removed',
      declined: (level) => `request for “${level}” declined`,
      'agent-activated': (level: string) => `activated with “${level}”`,
      'agent-deactivated': 'activation withdrawn',
      'token-created': 'client token created',
      'device-paired': 'paired',
      'device-removed': 'removed',
      'device-right-granted': (right) => `right “${right}” granted`,
      'device-right-withdrawn': (right) => `right “${right}” withdrawn`,
      'certificate-confirmed': 'confirmed in the window',
      'certificate-renewed': 'renewed by Minimap',
      'token-revoked': 'client token revoked'
    },
    inFile: {
      still: (level) => `“${level}” is still in the settings`,
      not: (level) => `“${level}” is not in the settings`
    },
    ways: {
      'window-card': 'request in the window',
      'window-list': 'in the window',
      settings: 'settings',
      'cli-create': 'terminal, minimap token create',
      'cli-grant': 'terminal, minimap token grant',
      'cli-revoke': 'terminal, minimap token revoke',
      'window-token': 'client tokens in the window',
      terminal: 'question in the terminal',
      expired: 'time ran out',
      'core-ended': 'Minimap ended',
      'token-revoked': 'client token revoked',
      outside: 'changed outside Minimap',
      unexplained: 'found like this at start, cause unknown',
      'before-journal': 'granted before the journal',
      'not-saved': 'change not saved',
      'settings-lost': 'settings could not be read',
      'after-newer': 'found after a newer version wrote the journal'
    }
  }
}
