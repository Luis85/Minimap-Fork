import type { InteractionMessages } from '../de/interactions'

export const interactions: InteractionMessages = {
  heading: 'Decisions',
  open: (count) => `Decisions (${count})`,
  empty: 'No decisions',
  list: 'Questions',
  origin: 'Origin',
  session: (name) => `Session ${name}`,
  unknownSession: 'Unknown session',
  environment: (name) => `Environment ${name}`,
  version: (version) => `Version ${version}`,
  state: {
    pending: 'Open',
    published: 'Published',
    answered: 'Answered',
    declined: 'Declined',
    expired: 'Expired',
    closed: 'Closed'
  },
  delivery: { stored: 'Saved', delivered: 'Delivered' },
  page: 'Agent page',
  pageUnavailable: 'Page unavailable',
  preview: 'Answer preview',
  recipient: 'To Claude',
  noSelection: 'No selection',
  declined: 'Declined',
  send: 'Send',
  decline: 'Decline',
  own: 'Own answer',
  ownText: 'Own answer',
  sendOwn: 'Send own answer',
  cancel: 'Cancel',
  sent: 'Sent',
  notSent: 'Not sent'
}
