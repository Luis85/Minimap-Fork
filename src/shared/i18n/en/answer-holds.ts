import type { answerHolds as german } from '../de/answer-holds'

/** Warum eine Antwort noch nicht beim Agenten ist, am Rechner und am Handy gleich (remote-control/432). */
export const answerHolds: typeof german = {
  busy: 'Goes to the agent after the current run',
  occupied: 'Not delivered yet: another session is writing in this folder',
  right:
    'Not delivered yet: the device lacks a right. Allow “Start sessions” and “Approvals and terminal input” on the computer.',
  handed: 'Not delivered yet: the Autopilot is working on this pull request',
  paused: 'Not delivered yet: Remote Control is off',
  off: 'Not delivered yet: questions from agents are off in this project',
  unsuited:
    'Not delivered: the provider or model is not taking work right now. Check the selection in the chat and send it a message.',
  failed: 'Not delivered: the chat could not be continued. A message in the chat tries again.',
  unclear: 'Not confirmed whether the agent got the answer. A message in the chat makes up for it.',
  unread: 'Not delivered yet: could not read which device the answer came from. A message in the chat makes up for it.',
  unconfirmed: 'The agent got the answer but did not finish. A message in the chat continues it.',
  archived: 'Not delivered yet: the chat is archived. Bring it back to go on.'
}
