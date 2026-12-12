export const reviewNotes = {
  add: 'Rückmeldung',
  title: 'Rückmeldung zur Auswahl',
  kind: 'Art',
  body: 'Rückmeldung',
  save: 'Speichern',
  cancel: 'Abbrechen',
  failed: 'Speichern nicht möglich. Prüfe, ob sich das Dokument oder die Rückmeldung geändert hat.',
  changed: 'Die Auswahl hat sich geändert. Markiere den Text erneut.',
  long: 'Die Auswahl ist zu lang. Markiere höchstens 32 000 Zeichen.',
  close: 'Rückmeldung schließen',
  next: 'Nächste Rückmeldung',
  previous: 'Vorherige Rückmeldung',
  kinds: {
    comment: 'Kommentar',
    question: 'Frage',
    change: 'Änderungswunsch',
    problem: 'Problem',
    suggestion: 'Vorschlag'
  },
  statuses: { open: 'Offen', review: 'Zur Prüfung', done: 'Erledigt' },
  actions: { open: 'Wieder öffnen', review: 'Zur Prüfung vorlegen', done: 'Erledigen' },
  jump: (start: number, end: number) => 'Zum Text · Zeile ' + start + (start === end ? '' : '–' + end),
  pin: (count: number) => (count === 1 ? 'Eine Rückmeldung zum Text' : count + ' Rückmeldungen zum Text')
}
