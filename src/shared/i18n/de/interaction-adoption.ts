/**
 * Zusammenfassung einer Fragerunde und ihre Übernahme in die Feature-Spezifikation (agent-driven-interactions/16,
 * Q45): Gruppen der Zusammenfassung, Wörter des geschriebenen Abschnitts und die Änderungsvorschau. Status immer als
 * Wort.
 */
import type { SummaryGroup } from '../../interactions/quick/grilling-summary'

const groups = {
  assumed: 'Annahmen',
  deviated: 'Abweichungen',
  decided: 'Entschieden',
  open: 'Offene Punkte'
} satisfies Record<SummaryGroup, string>

export const interactionAdoption = {
  summary: 'Zusammenfassung',
  groups,
  /** Der Abschnitt im Dokument; nur Text, den die App selbst schreibt. */
  record: {
    heading: 'Fragerunde',
    groups,
    own: (text: string) => `Eigene Antwort: ${text}`,
    recommended: (label: string) => `Empfehlung: ${label}`,
    comment: (text: string) => `Kommentar: ${text}`
  },
  recommended: (label: string) => `Empfehlung: ${label}`,
  target: 'Spezifikation',
  review: 'Übernahme prüfen',
  loading: 'Änderung wird berechnet',
  diff: (path: string) => `Geplante Änderung an ${path}`,
  newFile: 'Neue Datei',
  confirm: 'Übernehmen',
  cancel: 'Abbrechen',
  adopted: 'Übernommen',
  unchanged: 'Bereits übernommen',
  changed: 'Datei geändert, Vorschau neu berechnet',
  /** Warum die Vorschau oder das Schreiben nicht ging, je Grund. */
  failed: {
    unauthorized: 'Ziel außerhalb des Projekts',
    unsupported: 'Ziel ist kein Textdokument',
    unavailable: 'Datei nicht erreichbar',
    conflict: 'Frage geändert',
    other: 'Übernahme nicht möglich'
  }
}

export type InteractionAdoptionMessages = typeof interactionAdoption
