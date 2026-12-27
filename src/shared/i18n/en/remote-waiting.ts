import type { remoteWaiting as german } from '../de/remote-waiting'

export const remoteWaiting: typeof german = {
  title: 'Waiting messages',
  queued: 'Waiting',
  paused: 'Paused',
  withdraw: 'Take back',
  count: (count) => (count === 1 ? '1 message waiting' : `${count} messages waiting`),
  why: {
    denied: 'On hold because you denied a request.',
    unanswered: 'On hold because a request was left open.',
    interrupted: 'On hold because the previous task was interrupted.',
    failed: 'On hold because the previous task failed.',
    blocked: 'On hold because the chat did not accept it.',
    missing: 'On hold because an item is no longer there.'
  },
  unclear: 'It is unclear whether your message arrived.',
  send: 'Send now',
  later: 'Send after this task',
  again: 'Send again'
}
