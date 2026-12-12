import type { inboxAccess as German } from '../de/inbox-access'

export const inboxAccess: typeof German = {
  trust: 'Direct Markdown messages',
  options: { approval: 'Require approval', verified: 'Verified agents only', trusted: 'Trusted' },
  heading: 'Access',
  empty: 'No access requests',
  reload: 'Refresh',
  failed: 'Could not load or update permissions.',
  states: {
    pending: 'Approval required',
    approved: 'Approved',
    expired: 'Expired',
    revoked: 'Revoked',
    rejected: 'Declined'
  },
  rights: {
    read: 'Read',
    send: 'Send',
    create: 'Create',
    delegate: 'Delegate',
    claim: 'Claim',
    activate: 'Activate',
    continue: 'Continue',
    round: 'Rounds',
    execute: 'Run'
  },
  previous: 'Previous',
  requested: 'Requested',
  until: 'Valid until',
  once: 'Allow once',
  always: 'Always allow',
  reject: 'Decline',
  revoke: 'Revoke',
  confirm: 'Revoke access',
  cancel: 'Cancel'
}
