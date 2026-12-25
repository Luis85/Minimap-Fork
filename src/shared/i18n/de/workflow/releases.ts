/** Texte der Ansicht „Releases“ im Feature Backlog (releases/04, 05, 07 bis 12). */
import type { ReleaseFolderProblem, ReleaseWriteReason } from '../../../releases/change'
import type { ReleaseField, ReleaseInvalidReason, ReleaseStatus, ScopeEntry } from '../../../releases/model'

export const releases = {
  views: { features: 'Features', releases: 'Releases' },
  viewLabel: 'Ansicht',
  loading: 'Releases werden gelesen …',
  newRelease: 'Neues Release …',
  newTicketIn: (version: string) => `Neues Ticket in ${version}`,
  withoutFeature: 'ohne Feature',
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
    unreadable: 'Ordner der Releases nicht lesbar',
    truncated: 'Zu viele Dateien: älteste Versionen fehlen'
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
      follow_ups: 'Meldungen'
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
  risks: {
    title: 'Risiken',
    overdue: (days: number) => (days === 1 ? 'überfällig seit 1 Tag' : `überfällig seit ${days} Tagen`),
    blocked: (count: number) => `${count} blockiert`,
    shared: (count: number, releases: number) => `${count} in ${releases} Releases`
  },
  criteria: {
    tab: 'Freigabe',
    met: 'erfüllt',
    open: 'offen',
    sum: (met: number, total: number) => `${met} von ${total} erfüllt`,
    none: 'Keine Freigabekriterien',
    add: 'Kriterium hinzufügen',
    remove: (title: string) => `${title} entfernen`
  },
  notes: {
    tab: 'Release Notes',
    none: 'Keine Release Notes',
    generate: 'Entwurf erzeugen',
    regenerate: 'Neu erzeugen …',
    added: 'Neu',
    fixed: 'Behoben'
  },
  followUps: {
    tab: 'Meldungen',
    sum: (open: number, total: number) => `${open} von ${total} offen`,
    none: 'Keine Meldungen',
    assign: 'Meldung zuordnen'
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
  },
  planning: {
    backlog: 'Backlog',
    unplannedOnly: 'nicht eingeplant',
    search: 'Backlog durchsuchen',
    looseFeatures: 'Weitere Features',
    noMatches: 'Nichts gefunden',
    allPlanned: 'Alles eingeplant',
    /** „0.1.0 +1“: die kleinste Version und wie viele es noch sind. */
    badge: (version: string, more: number) => (more ? `${version} +${more}` : version),
    menu: (title: string) => `Aktionen für ${title}`,
    planIn: (version: string) => `Einplanen in ${version}`,
    moveTo: (version: string) => `Nach ${version} verschieben`,
    alsoIn: (version: string) => `Auch in ${version} einplanen`,
    remove: 'Aus dem Release nehmen',
    unsaved: 'ungespeichert',
    inReleases: (count: number) => `in ${count} Releases`,
    changes: (count: number) => (count === 1 ? '1 Änderung' : `${count} Änderungen`),
    files: (count: number) => (count === 1 ? '1 Datei' : `${count} Dateien`),
    discard: 'Verwerfen',
    save: 'Speichern …'
  },
  save: {
    title: 'Änderungen speichern',
    confirm: 'Speichern',
    empty: 'Keine Änderung',
    failed: 'Speichern fehlgeschlagen',
    written: (files: string) => `Geschrieben: ${files}`
  },
  publish: {
    open: 'Veröffentlichen …',
    title: (version: string) => `${version} veröffentlichen`,
    unfinished: (count: number) => `${count} nicht erledigt`,
    all: 'Alle',
    drop: 'Weglassen',
    confirm: 'Veröffentlichen'
  }
}
