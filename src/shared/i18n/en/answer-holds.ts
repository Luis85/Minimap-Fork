import type { answerHolds as german } from '../de/answer-holds'

/** Warum eine Antwort noch nicht beim Agenten ist, am Rechner und am Handy gleich (remote-control/432). */
export const answerHolds: typeof german = {
  busy: 'Goes to the agent after the current run',
  occupied: 'Not delivered yet: another session is writing in this folder',
  right: 'Not delivered yet: the device lacks the right',
  handed: 'Not delivered yet: the Autopilot is working on this pull request',
  paused: 'Not delivered yet: Remote Control is off',
  off: 'Not delivered yet: interactions are off in this project',
  unsuited: 'Not delivered: the agent is not taking work right now',
  failed: 'Not delivered: the chat cannot be continued',
  unclear: 'Not confirmed whether the agent got the answer'
}
