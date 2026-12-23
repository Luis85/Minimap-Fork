import type { azureDevOps as de } from '../de/azure-devops'

/** Die Seite „Azure DevOps“ (azure-devops/02). */
export const azureDevOps: typeof de = {
  title: 'Azure DevOps',
  organization: 'Organization',
  project: 'Project',
  address: 'Address',
  before: 'Previously',
  fromOrigin: 'From origin',
  connect: 'Connect',
  disconnect: 'Disconnect',
  disconnectTitle: 'Disconnect?',
  removed: 'Deleted',
  kept: 'Kept',
  unconfirmed: 'Not confirmed',
  changedConnection: 'Connection changed · not confirmed',
  review: 'Confirm connection …',
  checking: 'Checking connection',
  confirmTitle: 'Connect to Azure DevOps?',
  inRepository: 'In the repository',
  visibleTo: 'Visible to',
  everyone: 'everyone with access to the repository',
  cancel: 'Cancel',
  close: 'Close',
  invalidName: 'Letters, digits and hyphens only',
  invalidProject: 'Project name not allowed',
  retry: 'Try again',
  reasons: {
    'program-missing': 'az CLI not found',
    'extension-missing': 'az extension azure-devops is missing',
    'signed-out': 'Not signed in',
    'not-found-or-denied': 'Project not found or no access',
    timeout: 'Timed out',
    cancelled: 'Fetch cancelled',
    'too-many': 'Too many open work items · 2,000 at most',
    unavailable: 'Azure DevOps unreachable',
    invalid: 'Connection not allowed',
    changed: 'Connection has changed meanwhile',
    'not-saved': 'Connection not saved',
    busy: 'Connection is already being checked'
  }
}
