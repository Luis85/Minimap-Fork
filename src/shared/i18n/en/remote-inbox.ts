import type { remoteInbox as german } from '../de/remote-inbox'

export const remoteInbox: typeof german = {
  begin: 'New conversation',
  needsYou: 'Needs you',
  chats: 'Conversations',
  archive: 'Archive',
  archiveIt: 'Archive',
  reopen: 'Reopen',
  archived: 'Archived',
  empty: 'No conversations yet',
  emptyArchive: 'Archive empty',
  unread: 'Inbox could not be read',
  gone: 'This conversation is no longer available.',
  running: 'Working',
  agent: 'Agent',
  noAgent: 'No agent available',
  to: 'To',
  earlier: (count: number): string =>
    count === 1 ? '1 older message on the computer' : `${count} older messages on the computer`,
  cut: 'Shortened',
  asks: {
    question: 'Question',
    decision: 'Decision',
    permission: 'Permission',
    approval: 'Waiting to start',
    failed: 'Failed',
    uncertain: 'Outcome unclear',
    limit: 'Limit reached',
    stuck: 'Stuck',
    account: 'Account not ready'
  },
  reason: 'Reason',
  impact: 'If it waits',
  recommendation: 'Recommendation',
  note: 'Note',
  decide: 'Decide',
  orders: 'Tasks',
  state: {
    queued: 'Waiting',
    approval: 'Waiting to start',
    running: 'Working',
    failed: 'Failed',
    uncertain: 'Outcome unclear',
    blocked: 'On hold'
  },
  why: {
    paused: 'Inbox paused',
    'agent-paused': 'Paused · Resume on the computer',
    busy: 'After the running task',
    limit: 'Limit reached · Change on the computer',
    timeout: 'Time is up · Assign again',
    account: 'Account not ready · Check sign-in',
    model: 'Model missing · Check the profile',
    rights: 'Not allowed · Check the profile',
    mailbox: 'In the mailbox',
    interrupted: 'Interrupted · Assign again',
    locked: 'Folder locked · Trying again',
    journal: 'Delivery failed · Restart Minimap',
    unstarted: 'Not started · Send again'
  },
  emergency: 'Emergency stop',
  emergencyAsk: 'Stop all agents in all folders?',
  resume: 'Resume',
  action: { run: 'Start', retry: 'Try again', stop: 'Stop', cancel: 'Discard' },
  actionFor: (action: string, agent: string): string => `${action}: ${agent}`,
  confirm: {
    stop: (agent: string): string => `Stop ${agent}?`,
    cancel: (agent: string): string => `Discard the task for ${agent}?`
  },
  elsewhere: 'Decide on the computer',
  problem: {
    missing: 'Conversation no longer available.',
    changed: 'Changed in the meantime. Check the current state.',
    archived: 'Conversation is archived.',
    recipient: 'This agent accepts no messages.',
    ended: 'The run that asked has ended.',
    uncertain: 'Unconfirmed.',
    unavailable: 'Inbox not reachable right now.',
    right: 'Device not enabled.'
  }
}
