import type { inboxAlerts as German } from '../de/inbox-alerts'
export const inboxAlerts: typeof German = {
  title: 'Minimap · Inbox',
  count: (n) => (n === 1 ? 'One new notification' : n + ' new notifications'),
  delivery: 'Delivery',
  enabled: 'Desktop notifications',
  events: 'Events',
  kinds: {
    question: 'Questions for me',
    decision: 'Decisions',
    approval: 'Approvals',
    failure: 'Failed runs',
    completed: 'Completed tasks',
    message: 'New messages'
  },
  failed: 'Could not save settings.'
}
