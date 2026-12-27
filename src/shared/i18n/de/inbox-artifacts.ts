export const inboxArtifacts = {
  attach: 'Kopie anhängen …',
  title: 'Datei in die Unterhaltung kopieren',
  source: 'Projektpfad',
  limit: (mb: number) => 'bis ' + mb + ' MiB',
  cancel: 'Abbrechen',
  confirm: 'Kopieren und anhängen',
  close: 'Schließen',
  noPreview: (bytes: number) => 'Keine Textvorschau · ' + bytes + ' Byte',
  errors: {
    outside: 'Kein sicherer relativer Projektpfad',
    'credential-file': 'Die Datei enthält Zugangsdaten.',
    missing: 'Datei fehlt',
    'too-large': 'Die Datei ist zu groß.',
    archived: 'Die Unterhaltung ist nicht geöffnet.',
    unavailable: 'Inbox nicht verfügbar',
    failed: 'Datei nicht verfügbar'
  }
}
