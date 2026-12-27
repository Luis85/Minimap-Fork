import type { remoteLapsed as german } from '../de/remote-lapsed'

export const remoteLapsed: typeof german = {
  title: 'Undelivered messages',
  state: 'Not delivered.',
  why: {
    off: 'Remote Control was turned off on the computer.',
    restart: 'Minimap was restarted.'
  },
  unclear: 'It is unclear whether your message arrived.',
  bare: 'Images and files are missing.',
  resend: 'Send again',
  count: (count) => (count === 1 ? '1 message not delivered' : `${count} messages not delivered`)
}
