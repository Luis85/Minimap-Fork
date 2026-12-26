import type { remoteVerdict as german } from '../de/remote-verdict'

export const remoteVerdict: typeof german = {
  title: 'Judge answer',
  sends: (text) => `Send “${text}”`
}
