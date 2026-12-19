/** Der Baustein `report` (agent-driven-interactions/30): Befunde, Belege und Prüfungen, Status immer als Wort. */
export const interactionReport = {
  revision: (revision: string) => `Stand ${revision}`,
  evidenceRevision: (revision: string) => `Beleg aus ${revision}`,
  counts: (evidenced: number, open: number) => `${evidenced} belegt · ${open} offen`,
  filter: 'Filter',
  filters: { all: 'Alle', evidenced: 'Belegt', open: 'Offen' },
  view: 'Ansicht',
  table: 'Tabelle',
  chart: 'Diagramm',
  findings: 'Befunde',
  finding: 'Befund',
  evidence: 'Beleg',
  source: 'Quelle',
  noSource: 'Keine Quelle',
  noneShown: 'Keine Befunde',
  /** Der Zustand eines Belegs; nur `evidenced` heißt belegt. */
  state: {
    evidenced: 'Belegt',
    checking: 'Wird geprüft',
    stale: 'Veraltet',
    missing: 'Quelle fehlt',
    unverifiable: 'Nicht prüfbar',
    unchecked: 'Ungeprüft'
  },
  location: (path: string, line: number | undefined) => (line === undefined ? path : `${path} · Zeile ${line}`),
  excerpt: 'Ausschnitt',
  impact: 'Wirkung',
  uncertainty: 'Unsicherheit',
  next: 'Nächster Schritt',
  openSource: 'Stelle öffnen',
  notFound: 'Datei nicht in dieser Umgebung',
  checks: 'Prüfungen',
  checked: (checked: number, total: number) => `${checked} von ${total} Anforderungen geprüft`,
  requirement: 'Anforderung',
  test: 'Test',
  result: 'Ergebnis',
  status: 'Status',
  noTest: 'Kein Test',
  /** Ergebnis eines Tests; ohne Test oder Ergebnis nie „bestanden“. */
  checkState: {
    passed: 'Bestanden',
    failed: 'Fehlgeschlagen',
    skipped: 'Übersprungen',
    not_run: 'Nicht gelaufen',
    untested: 'Kein Test'
  },
  requirementState: { checked: 'Geprüft', unchecked: 'Ungeprüft' }
}

export type InteractionReportMessages = typeof interactionReport
