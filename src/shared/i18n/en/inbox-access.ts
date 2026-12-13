import type { inboxAccess as German } from '../de/inbox-access'

export const inboxAccess: typeof German = {
  setup: {
    project: 'Set up project',
    open: 'Set up project …',
    groups: {
      protocol: 'Protocol',
      schemas: 'JSON schemas',
      examples: 'Examples',
      skill: 'Agent skill',
      profiles: 'Sample profiles',
      ignore: 'Git rule'
    },
    status: { missing: 'New', append: 'Append', managed: 'Installed', preserved: 'Kept' },
    apply: 'Apply selection',
    revoke: 'Remove setup …',
    remove: 'Remove selection',
    cancel: 'Cancel',
    removed: (count: number) => count + ' files reverted',
    saved: (count: number) => count + ' files installed',
    stale: 'Files changed. Open the preview again.',
    failed: 'Setup failed.',
    unavailable: 'Inbox unavailable.',
    configuration: 'MCP configuration',
    verify: 'Check connection',
    coordinator: 'Protocol 2 · Coordinator verified',
    verified: 'Protocol 2 · Coordinator verified · MCP executable found',
    missing: 'MCP executable missing',
    copy: 'Copy configuration',
    copied: 'Copied',
    copyError: 'Copy failed.',
    environment: 'Main folder'
  },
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
