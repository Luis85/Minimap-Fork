import type { AnswerHold } from '../../interactions/answer-hold'

/** Warum eine Antwort noch nicht beim Agenten ist, am Rechner und am Handy gleich (remote-control/432). */
export const answerHolds: Record<AnswerHold, string> = {
  busy: 'Geht nach dem laufenden Auftrag an den Agenten',
  occupied: 'Noch nicht zugestellt: Eine andere Session schreibt in diesem Ordner',
  right: 'Noch nicht zugestellt: Dem Gerät fehlt das Recht dafür',
  handed: 'Noch nicht zugestellt: Der Autopilot arbeitet an diesem Pull Request',
  paused: 'Noch nicht zugestellt: Remote Control ist aus',
  off: 'Noch nicht zugestellt: Interaktionen sind in diesem Projekt aus',
  unsuited: 'Nicht zugestellt: Der Agent nimmt gerade keinen Auftrag an',
  failed: 'Nicht zugestellt: Der Chat lässt sich nicht fortsetzen',
  unclear: 'Nicht bestätigt, ob der Agent die Antwort bekam'
}
