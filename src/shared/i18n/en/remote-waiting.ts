import type { remoteWaiting as german } from '../de/remote-waiting'

export const remoteWaiting: typeof german = {
  title: 'Waiting messages',
  queued: 'Waiting',
  folder: 'Waiting for the working folder',
  paused: 'Paused',
  withdraw: 'Take back',
  count: (count) => (count === 1 ? '1 message waiting' : `${count} messages waiting`),
  after: 'Your waiting message goes out next.',
  why: {
    failed: 'On hold because two tasks failed in a row.',
    blocked: 'On hold because the chat is not accepting it right now.',
    missing: 'On hold because an item is no longer there.',
    right: 'On hold because the device lacks permission for approvals.'
  },
  unclear: 'It is unclear whether your message arrived.',
  send: 'Send now',
  later: 'Send after this task',
  again: 'Send again'
}
