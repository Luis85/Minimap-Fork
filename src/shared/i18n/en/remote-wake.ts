import type { remoteWake as german } from '../de/remote-wake'

export const remoteWake: typeof german = {
  title: 'Wake on change',
  file: 'File in the project',
  text: 'Message',
  on: 'Wake',
  off: 'Stop waking',
  active: 'Wakes on change',
  halted: 'Waking on hold',
  reason: { limit: 'Woken five times in a row', run: 'Last prompt did not finish' }
}
