import type { AnswerHold } from '../../interactions/answer-hold'

/** Warum eine Antwort noch nicht beim Agenten ist, am Rechner und am Handy gleich (remote-control/432). */
export const answerHolds: Record<AnswerHold, string> = {
  busy: 'Geht nach dem laufenden Auftrag an den Agenten',
  occupied: 'Noch nicht zugestellt: Eine andere Session schreibt in diesem Ordner',
  right:
    'Noch nicht zugestellt: Dem Gerät fehlt ein Recht. Erlaube am Rechner „Sessions starten“ und „Freigaben und Terminaleingaben“.',
  handed: 'Noch nicht zugestellt: Der Autopilot arbeitet an diesem Pull Request',
  paused: 'Noch nicht zugestellt: Remote Control ist aus',
  off: 'Noch nicht zugestellt: Fragen der Agenten sind in diesem Projekt aus',
  unsuited:
    'Nicht zugestellt: Anbieter oder Modell nehmen gerade keinen Auftrag an. Prüfe die Auswahl im Chat und schreib ihm.',
  failed: 'Nicht zugestellt: Der Chat ließ sich nicht fortsetzen. Eine Nachricht im Chat versucht es noch einmal.',
  unclear: 'Nicht bestätigt, ob der Agent die Antwort bekam. Eine Nachricht im Chat holt es nach.',
  unread:
    'Noch nicht zugestellt: Es ließ sich nicht lesen, von welchem Gerät die Antwort kam. Eine Nachricht im Chat holt es nach.',
  unconfirmed: 'Der Agent bekam die Antwort, wurde aber nicht fertig. Eine Nachricht im Chat setzt ihn fort.',
  archived: 'Noch nicht zugestellt: Der Chat ist archiviert. Hol ihn zurück, dann geht es weiter.'
}
