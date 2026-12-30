import type { remoteQuestions as german } from '../de/remote-questions'

import { answerHolds } from './answer-holds'

/** Fragen der Agenten in einem Chat auf der Handyseite (Teil von `remote.ts`, remote-control/431). */
export const remoteQuestions: typeof german = {
  state: { answered: 'Answered', declined: 'Declined', expired: 'Expired', closed: 'Closed' },
  onComputer: 'Complete only on the computer',
  right: 'This device may not answer. Allow “Approvals and terminal input” on the computer.',
  hold: answerHolds,
  unsent: 'Not sent',
  problem: {
    newer: 'The question has changed.',
    earlier: 'Already answered.',
    gone: 'This question no longer exists.',
    invalid: 'That does not fit the question.',
    failed: 'Not saved.',
    uncertain: 'Not confirmed. Send again.',
    offline: 'No connection. Send again.'
  }
}
