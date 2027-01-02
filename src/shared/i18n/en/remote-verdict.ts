import type { remoteVerdict as german } from '../de/remote-verdict'

export const remoteVerdict: typeof german = {
  title: 'Judge answer',
  help: 'Bring me up to speed: What is done, what is still open, and what do you need from me? Keep it simple.',
  sends: (text) => `Send “${text}”`
}
