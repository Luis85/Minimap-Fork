import type { Messages } from '../de'

/** Continuing in a new chat (M15, ticket 70; D07, D22, D37, D41). */
export const nativeContinuation: Messages['nativeContinuation'] = {
  action: 'Continue in new chat',
  title: 'Continue in new chat',
  target: 'Recipient',
  workContext: 'Work context',
  withoutContext: 'No work context',
  text: 'Handoff',
  version: (title: string, revision: number) => `${title} · V${revision}`,
  loaded: (count: number) => `Loaded · ${count === 1 ? '1 source' : `${count} sources`} · not carried over`,
  empty: 'No base context',
  reload: 'Reload base context',
  open: 'Open new draft',
  confirm: 'Confirm',
  cancel: 'Cancel',
  failures: {
    unavailable: 'Not available',
    open: 'Draft not opened',
    bind: 'Handoff not attached',
    changed: 'Work context changed · check again'
  },
  fromSession: {
    parts: 'Take over from session',
    part: { ask: 'Last message', latest: 'Last reply', files: 'Changed files' },
    prompt: 'Task',
    placeholder: 'Message to the agent',
    mainFolder: 'Main folder',
    start: 'Start session',
    starting: 'Starting …',
    reasons: {
      empty: 'Task missing',
      'too-large': 'Task too long',
      'no-history': 'History not readable'
    }
  },
  label: 'Handoff',
  states: {
    ready: 'Ready',
    blocked: 'Blocked',
    pending: 'Sending',
    sent: 'Transmitted',
    unclear: 'Transmission uncertain'
  },
  causes: {
    private: 'Section private',
    revoked: 'Access revoked',
    'identity-changed': 'Account changed',
    paused: 'Work context paused',
    closed: 'Work context completed',
    changed: 'Content changed',
    'source-missing': 'Handoff deleted',
    other: 'No access'
  },
  remove: 'Remove',
  recheck: 'Check again',
  show: 'Text'
}
