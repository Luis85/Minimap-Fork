import type { remoteQuestions as german } from '../de/remote-questions'

import { answerHolds } from './answer-holds'

/** Fragen der Agenten in einem Chat auf der Handyseite (Teil von `remote.ts`, remote-control/431). */
export const remoteQuestions: typeof german = {
  state: { answered: 'Answered', declined: 'Declined', expired: 'Expired', closed: 'Closed' },
  onComputer: 'See the full version on the computer',
  answerThere: 'View and answer on the computer',
  blocking: 'The agent is waiting for you',
  right: 'This device may not answer. Allow “Approvals and terminal input” on the computer.',
  hold: answerHolds,
  changed: 'The question has changed.',
  keep: 'Keep text',
  unsent: 'Not sent',
  problem: {
    right: 'This device may no longer answer.',
    earlier: 'Already answered.',
    gone: 'This question no longer exists.',
    invalid: 'That does not fit the question.',
    failed: 'Not saved.',
    uncertain: 'Not confirmed. Send again.',
    offline: 'No connection. Send again.'
  }
}
