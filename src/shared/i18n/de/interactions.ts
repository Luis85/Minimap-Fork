/** Der App-Rahmen der Interaktionsseiten (agent-driven-interactions/04, bedienung.md). */
import type { InteractionState } from '../../interactions/interaction'
import type { SentAnswer } from '../../interactions/custom-page'

export const interactions = {
  heading: 'Entscheidungen',
  open: (count: number) => `Entscheidungen (${count})`,
  empty: 'Keine Entscheidungen',
  list: 'Fragen',
  origin: 'Herkunft',
  session: (name: string) => `Session ${name}`,
  unknownSession: 'Unbekannte Session',
  environment: (name: string) => `Umgebung ${name}`,
  version: (version: number) => `Fassung ${version}`,
  state: {
    pending: 'Offen',
    published: 'Veröffentlicht',
    answered: 'Beantwortet',
    declined: 'Abgelehnt',
    expired: 'Abgelaufen',
    closed: 'Geschlossen'
  } satisfies Record<InteractionState, string>,
  delivery: { stored: 'Gespeichert', delivered: 'Zugestellt' } satisfies Record<SentAnswer['delivery'], string>,
  page: 'Seite des Agenten',
  pageUnavailable: 'Seite nicht verfügbar',
  preview: 'Antwortvorschau',
  recipient: 'An Claude',
  noSelection: 'Keine Auswahl',
  declined: 'Abgelehnt',
  send: 'Senden',
  decline: 'Ablehnen',
  own: 'Eigene Antwort',
  ownText: 'Eigene Antwort',
  sendOwn: 'Eigene Antwort senden',
  cancel: 'Abbrechen',
  sent: 'Gesendet',
  notSent: 'Nicht gesendet'
}

export type InteractionMessages = typeof interactions
