/** Texte der Ansicht „Releases“ im Feature Backlog (releases/04). */
import type { ReleaseFolderProblem, ReleaseWriteReason } from '../../../releases/change'
import type { ReleaseField, ReleaseInvalidReason, ReleaseStatus, ScopeEntry } from '../../../releases/model'

export const releases = {
  views: { features: 'Features', releases: 'Releases' },
  viewLabel: 'Ansicht',
  loading: 'Releases werden gelesen …',
  newRelease: 'Neues Release …',
  lists: { open: 'Offen', closed: 'Abgeschlossen' },
  listLabel: 'Releases',
  kind: { epic: 'Epic', feature: 'Feature', ticket: 'Ticket' } satisfies Record<ScopeEntry['kind'], string>,
  featureCount: (count: number) => (count === 1 ? '1 Feature' : `${count} Features`),
  status: {
    planned: 'geplant',
    'in-progress': 'in Arbeit',
    released: 'veröffentlicht',
    cancelled: 'abgesagt'
  } satisfies Record<ReleaseStatus, string>,
  ticketState: { done: 'erledigt', archived: 'archiviert', blocked: 'blockiert', none: 'ohne Status' },
  progress: (done: number, total: number) =>
    total === 1 ? `${done} von 1 Ticket erledigt` : `${done} von ${total} Tickets erledigt`,
  discarded: (count: number) => `${count} verworfen`,
  noScope: 'Kein Umfang',
  noTickets: 'Keine Tickets',
  noDate: 'ohne Datum',
  notFound: 'nicht gefunden',
  openFile: 'Datei öffnen',
  invalid: {
    unreadable: 'Datei nicht lesbar',
    'no-frontmatter': 'Keine Frontmatter',
    'invalid-yaml': 'Frontmatter nicht lesbar',
    'newer-schema': 'Neueres Format',
    'invalid-version': 'Version ist kein SemVer',
    'version-mismatch': 'Version ungleich Dateiname'
  } satisfies Record<ReleaseInvalidReason, string>,
  folder: {
    outside: 'Ordner der Releases liegt außerhalb der Umgebung',
    unreadable: 'Ordner der Releases nicht lesbar'
  } satisfies Record<ReleaseFolderProblem, string>,
  problems: {
    invalidFields: (fields: string) => `Ungültig: ${fields}`,
    entry: (field: string, entry: number) => `${field} (Eintrag ${entry})`,
    missing: (field: string) => `${field} (fehlt)`,
    fields: {
      schema_version: 'Format',
      version: 'Version',
      name: 'Name',
      planned_release_date: 'Zieldatum',
      release_date: 'Veröffentlicht am',
      status: 'Status',
      scope: 'Umfang',
      shipped: 'Ausgeliefert',
      criteria: 'Freigabekriterien',
      follow_ups: 'Nachbeobachtung'
    } satisfies Record<ReleaseField, string>
  },
  page: {
    back: 'Releases',
    version: 'Version',
    name: 'Name',
    status: 'Status',
    planned: 'Zieldatum',
    released: 'Veröffentlicht am',
    progress: 'Fortschritt',
    scope: 'Umfang'
  },
  create: {
    title: 'Neues Release',
    optional: 'optional',
    file: 'Datei',
    next: 'Release anlegen …',
    confirm: 'Release anlegen',
    back: 'Zurück',
    empty: 'Keine Änderung',
    reasons: {
      'folder-not-open': 'Kein Ordner geöffnet',
      'invalid-version': 'Version ist kein SemVer',
      'invalid-fields': 'Angaben ungültig',
      'invalid-file': 'Datei ungültig',
      released: 'Schon veröffentlicht',
      changed: 'Datei inzwischen geändert',
      exists: 'Version gibt es schon',
      refused: 'Ordner liegt außerhalb der Umgebung',
      failed: 'Anlegen fehlgeschlagen'
    } satisfies Record<ReleaseWriteReason, string>
  }
}
