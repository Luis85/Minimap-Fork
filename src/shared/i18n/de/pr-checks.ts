export const prChecks = {
  title: 'Lokale Workflow-Prüfungen',
  required: 'Pflicht',
  optional: 'Optional',
  ready: 'Alle Pflichtprüfungen bestanden',
  pending: 'Pflichtprüfungen offen',
  none: 'Keine Pflichtprüfungen',
  unreadable: 'Ticket nicht lesbar',
  local: {
    title: 'Checks auf diesem Rechner',
    allPassed: 'Alle Pflicht-Checks bestanden',
    progress: (done: number, all: number) => `${done} von ${all} Pflicht-Checks bestanden`,
    optionalOnly: 'Keine Pflicht-Checks',
    missing: (names: string) => `Es fehlt noch: ${names}`,
    unreadable: 'Checks nicht lesbar',
    commit: (hash: string) => `Commit ${hash}`,
    older: (hash: string) => `Commit ${hash}, nicht der neueste`,
    states: {
      passed: 'Bestanden',
      failed: 'Durchgefallen',
      running: 'Läuft',
      held: 'Wartet',
      approval: 'Wartet auf Freigabe',
      cancelled: 'Abgebrochen',
      broken: 'Ohne Ergebnis',
      stale: 'Veraltet',
      missing: 'Nicht gelaufen',
      skipped: 'Übersprungen',
      absent: 'Nicht gefunden',
      empty: 'Noch leer',
      'not-run': 'Nicht gelaufen',
      unavailable: 'Nicht lesbar'
    },
    because: {
      commit: 'Für den neuesten Commit gibt es noch kein Ergebnis.',
      definition: 'Er lief in einer anderen Fassung als der im Ziel-Branch.',
      uncommitted: 'Beim Lauf gab es Änderungen ohne Commit.'
    },
    approval: 'Du hast diese Fassung auf diesem Rechner noch nicht freigegeben.',
    /** Eine Sichtprüfung (checks/16). */
    /** Ein Dokument, das ein Mensch liest (checks/24). */
    document: { passed: 'Akzeptiert', failed: 'Abgelehnt', held: 'Wartet auf dich' },
    yourTurn: 'Wartet auf deine Prüfung',
    byHuman: 'Von einem Menschen geprüft',
    absent: 'Für diesen Pull Request ist er noch nicht gelaufen.',
    /** Er ist für eine der geänderten Dateien wesentlich (checks/22). */
    touches: 'Betrifft diese Änderung',
    /** Ein Check, der woanders läuft (checks/19). */
    elsewhere: 'Läuft woanders',
    remoteName: (name: string) => `Dort läuft er als „${name}“.`,
    notThere: 'Die Plattform meldet für diesen Commit keinen Check dieses Namens.',
    cut: 'Anfang gekürzt',
    noOutput: 'Keine Ausgabe',
    notRead:
      'Ergebnis nicht lesbar. Der Lauf liegt in einem Ordner, der gerade nicht offen ist, oder ist älter als 90 Tage.',
    review: 'Prüfen',
    openCheck: 'Check öffnen',
    openRun: 'Lauf öffnen',
    durations: 'Laufzeiten'
  },
  states: {
    missing: 'Fehlt',
    running: 'Läuft',
    failed: 'Fehlgeschlagen',
    cancelled: 'Abgebrochen',
    stale: 'Veraltet',
    passed: 'Bestanden',
    unavailable: 'Nicht verfügbar',
    skipped: 'Übersprungen',
    'not-applicable': 'Nicht anwendbar',
    unknown: 'Unbekannt'
  }
}
