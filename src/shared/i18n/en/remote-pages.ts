import type { remotePages as german } from '../de/remote-pages'
import { retentionChoice } from './page-retention'

export const remotePages: typeof german = {
  title: 'Reports',
  empty: 'No reports yet',
  gone: 'This report is no longer available.',
  ticketGone: 'This ticket is no longer available.',
  created: 'Created',
  updated: 'Updated',
  purpose: { report: 'Report', decision: 'Decision', quiz: 'Quiz' },
  onComputer: 'Open on the computer',
  made: 'Created',
  openOne: (kind, title) => `Open ${kind.toLowerCase()}${title ? `: ${title}` : ''}`,
  several: (count) => `Open ${count} reports`,
  all: (count) => `Show all ${count}`,
  notKept: 'No longer kept',
  retention: 'Kept for',
  retentionChoice,
  retentionPlace: 'Change on the computer: Settings, “Decisions”',
  access: 'Chats may publish reports',
  on: 'Allowed',
  off: 'Off',
  allow: 'Allow',
  revoke: 'Take back',
  problem: {
    missing: 'Project no longer open',
    unavailable: 'Switched off on the computer',
    unsaved: 'Not saved',
    right: 'This device may not do that',
    uncertain: 'Not confirmed'
  },
  ask: (project) =>
    `All chats in “${project}” may publish and change reports and questions.\n` +
    'To take it back: on the computer in Settings, “Decisions in this folder”, on the phone in Projects, “Reports”.'
}
