import type { accounts as de } from '../de/accounts'

export const accounts: typeof de = {
  add: 'Add account …',
  name: 'Name',
  folder: 'Folder',
  choose: 'Choose …',
  create: 'Add',
  createFolder: (folder) => `Create ${folder} empty?`,
  createConfirm: 'Create',
  rename: 'Rename',
  renameOf: (name) => `Rename “${name}”`,
  save: 'Save',
  remove: 'Remove',
  removeOf: (name) => `Remove “${name}”`,
  removeQuestion: (name) => `Remove “${name}” from Minimap?`,
  running: (name, count) =>
    count === 1 ? `A session of “${name}” is running.` : `${count} sessions of “${name}” are running.`,
  close: 'Close',
  defaultAccount: 'Default account',
  states: {
    'signed-in': 'signed in',
    'signed-out': 'signed out',
    unreachable: 'unreachable',
    limited: (time) => `limit until ${time}`,
    limitedOpen: 'limit reached',
    duplicate: (name) => `same account as “${name}”`
  },
  reasons: {
    'invalid-name': 'Invalid name',
    'duplicate-name': 'Name taken',
    'folder-not-absolute': 'Not a full path',
    'folder-missing': 'Folder missing',
    'not-a-folder': 'Not a folder',
    'folder-failed': 'Folder not accessible',
    'duplicate-folder': 'Folder already added',
    'unknown-account': 'Account no longer listed',
    'first-account': 'The first account stays',
    'sessions-running': 'Sessions are running',
    'sessions-unknown': 'Running sessions unknown',
    unsaved: 'Not saved'
  }
}
