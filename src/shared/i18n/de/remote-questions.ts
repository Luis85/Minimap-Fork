import { answerHolds } from './answer-holds'

/** Fragen der Agenten in einem Chat auf der Handyseite (Teil von `remote.ts`, remote-control/431). */
export const remoteQuestions = {
  state: { answered: 'Beantwortet', declined: 'Abgelehnt', expired: 'Abgelaufen', closed: 'Geschlossen' },
  onComputer: 'Vollständig am Rechner ansehen',
  /** Bei einer Art, zu der der Agent keinen Titel schrieb. */
  answerThere: 'Am Rechner ansehen und beantworten',
  blocking: 'Der Agent wartet auf dich',
  right: 'Antworten darf dieses Gerät nicht. Erlaube am Rechner „Freigaben und Terminaleingaben“.',
  /** Warum der Agent die Antwort noch nicht hat (432). */
  hold: answerHolds,
  /** Der Agent änderte die Frage, während hier jemand antwortete: Sein Text gilt der neuen erst nach einem Ja. */
  changed: 'Die Frage wurde geändert.',
  keep: 'Text behalten',
  /** Der Text, den eine Antwort von einem anderen Gerät überholte. */
  unsent: 'Nicht gesendet',
  /** Warum eine Antwort nicht gilt. */
  problem: {
    right: 'Dieses Gerät darf nicht mehr antworten.',
    earlier: 'Schon beantwortet.',
    gone: 'Diese Frage gibt es nicht mehr.',
    invalid: 'Das passt nicht zur Frage.',
    failed: 'Nicht gespeichert.',
    uncertain: 'Nicht bestätigt. Noch einmal senden.',
    offline: 'Keine Verbindung. Noch einmal senden.'
  }
}
