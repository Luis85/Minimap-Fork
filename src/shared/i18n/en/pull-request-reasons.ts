import type { pullRequestReasons as de } from '../de/pull-request-reasons'

/** Die englischen Wörter zu `../de/pull-request-reasons.ts`. */
export const pullRequestReasons: typeof de = {
  missing: 'missing',
  damaged: 'record damaged',
  copies: 'two versions of the record',
  unavailable: 'unavailable',
  cancelled: 'cancelled',
  offline: 'not reachable',
  'signed-out': 'not signed in',
  'rate-limit': 'request limit reached',
  invalid: 'not valid',
  busy: 'busy',
  stale: 'no longer current',
  unsupported: 'not supported',
  forbidden: 'no permission',
  'no-diff': 'no diff available',
  'no-repository': 'no repository',
  'switched-off': 'Azure DevOps extension off',
  'program-missing': 'az CLI missing',
  'extension-missing': 'az extension missing',
  'not-found-or-denied': 'not found or no access',
  timeout: 'timed out',
  'not-connected': 'Azure DevOps not connected',
  'other-project': 'origin belongs to another project'
}
