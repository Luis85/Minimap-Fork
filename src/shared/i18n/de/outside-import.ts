export const outsideImport = {
  allow: 'Freigeben',
  title: 'Import & Sync',
  confirmTitle: 'Externe Auswahl freigeben?',
  confirmPaths: (paths: string) => `Diese Quellen zum Lesen freigeben?\n\n${paths}`,
  files: 'Dateien wählen',
  folders: 'Ordner wählen',
  drop: 'Externe Dateien und Ordner hier ablegen oder einfügen.',
  target: 'Zielordner im Projekt',
  root: 'Projektordner',
  contents: 'Nur Ordnerinhalt übernehmen',
  overview: 'Übersicht',
  history: 'Verlauf',
  cancel: 'Abbrechen',
  reason: {
    invalid: 'Auswahl oder Ziel ungültig.',
    denied: 'Zugriff verweigert.',
    missing: 'Quelle oder Ziel fehlt.',
    changed: 'Dateistand geändert. Vorschau erneut prüfen.',
    space: 'Nicht genügend Speicherplatz.',
    budget: 'Sicherungsbudget reicht nicht aus.',
    io: 'Dateizugriff fehlgeschlagen.',
    busy: 'Ein Vorgang läuft bereits.',
    cancelled: 'Abgebrochen',
    expired: 'Freigabe oder Sicherung abgelaufen.',
    storage: 'Lokaler Speicher nicht verfügbar.',
    conflict: 'Offener Konflikt.'
  }
}
