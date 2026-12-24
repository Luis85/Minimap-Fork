import type { Messages } from '../de'

export const agentReasons: Messages['agentReasons'] = {
  'unknown-operation': 'unknown operation',
  'invalid-input': 'invalid input',
  'no-caller': 'unknown caller',
  'no-access': 'no access',
  'access-pending': 'access requested',
  'access-expired': 'access expired',
  'access-revoked': 'access ended',
  'outside-scope': 'other environment',
  'user-active': 'user is working',
  'app-not-running': 'Minimap is not running',
  'server-disabled': 'server minimap off',
  'extension-off': 'extension off',
  'api-version-mismatch': 'version mismatch',
  'reply-too-large': 'reply too large',
  'operation-failed': 'failed',
  'no-window': 'no window',
  'window-hidden': 'window hidden',
  'capture-failed': 'capture failed',
  'not-visible': 'place not on screen',
  'no-previous-view': 'no previous view',
  'not-found': 'not found',
  'revision-changed': 'conflict'
}
