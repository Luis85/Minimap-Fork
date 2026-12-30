import { answerHolds } from './answer-holds'

/** Fragen der Agenten in einem Chat auf der Handyseite (Teil von `remote.ts`, remote-control/431). */
export const remoteQuestions = {
  state: { answered: 'Beantwortet', declined: 'Abgelehnt', expired: 'Abgelaufen', closed: 'Geschlossen' },
  onComputer: 'Vollständig nur am Rechner',
  right: 'Antworten darf dieses Gerät nicht. Erlaube am Rechner „Freigaben und Terminaleingaben“.',
  /** Warum der Agent die Antwort noch nicht hat (432). */
  hold: answerHolds,
  /** Der Text, den eine Antwort von einem anderen Gerät überholte. */
  unsent: 'Nicht gesendet',
  /** Warum eine Antwort nicht gilt. */
  problem: {
    newer: 'Die Frage wurde geändert.',
    earlier: 'Schon beantwortet.',
    gone: 'Diese Frage gibt es nicht mehr.',
    invalid: 'Das passt nicht zur Frage.',
    failed: 'Nicht gespeichert.',
    uncertain: 'Nicht bestätigt. Noch einmal senden.',
    offline: 'Keine Verbindung. Noch einmal senden.'
  }
}
