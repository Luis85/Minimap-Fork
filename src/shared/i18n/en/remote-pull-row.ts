import type { remotePullRow as german } from '../de/remote-pull-row'

export const remotePullRow: typeof german = {
  waits: {
    answer: 'Waiting for your answer',
    ci: 'CI is failing',
    conflict: 'Conflict with the base',
    review: 'Ready for review',
    merge: 'Ready to merge'
  },
  noNumber: 'No number',
  chat: 'Chat is working'
}
