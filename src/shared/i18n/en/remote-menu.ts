import type { remoteMenu as german } from '../de/remote-menu'

export const remoteMenu: typeof german = {
  title: 'Actions',
  chat: 'Chat',
  wake: 'Wake up',
  file: 'On change',
  daily: 'Daily',
  events: 'By the agent',
  halted: 'Paused',
  off: 'Off',
  subscriptions: (count) => (count === 1 ? '1 subscription' : `${count} subscriptions`),
  offline: 'No connection',
  busy: 'Busy right now',
  running: 'The agent is still working',
  asks: 'A question is open'
}
