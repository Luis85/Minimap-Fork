import type { remoteWake as german } from '../de/remote-wake'

export const remoteWake: typeof german = {
  title: 'Wake on change',
  file: 'File in the project',
  text: 'Message',
  on: 'Wake',
  off: 'Stop waking',
  active: 'Wakes on its own',
  halted: 'Waking on hold',
  reason: { limit: 'Woken five times in a row', run: 'Last prompt did not finish', day: 'Woken 30 times in 24 hours' },
  daily: 'Wake daily',
  time: 'Time',
  again: (time) => `Once, ${time}`,
  events: 'Wake by the agent',
  none: 'None',
  fileChanged: 'File changed',
  once: 'Once',
  until: (time) => `Until ${time}`,
  end: (what) => `End: ${what}`,
  endAll: 'End all',
  forbid: 'No longer allow',
  allow: 'Allow'
}
