import type { studioDev as German } from '../de/studio-dev'

export const studioDev: typeof German = {
  open: 'Open dev browser',
  failed: 'Dev browser not opened',
  reasons: {
    'no-prototype': 'no prototype of the session',
    'ambiguous-prototype': 'several prototypes, choose in the Studio',
    'foreign-session': 'prototype of another session',
    'no-environment': 'no environment open'
  }
}
