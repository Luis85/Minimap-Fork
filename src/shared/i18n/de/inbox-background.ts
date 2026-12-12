export const inboxBackground = {
  title: 'Hintergrundbetrieb',
  enable: 'Inbox nach dem Schließen dieser Umgebung weiter ausführen',
  scope:
    'Gilt für diese Inbox und ihre Worktrees. Beim nächsten Öffnen der Umgebung wird die Einstellung wieder angewendet.',
  unavailable: 'Systemstatus oder Freigabe nicht verfügbar. Einstellung prüfen.',
  status: (roots: number, running: number, paused: number) =>
    'Minimap · Inbox · ' + roots + ' aktiv · ' + running + ' in Arbeit · ' + paused + ' pausiert',
  open: 'Minimap öffnen',
  stop: 'Alle Inboxen anhalten …',
  quit: 'Minimap beenden',
  confirm: 'Alle Inboxen anhalten und laufende Aufträge stoppen?',
  cancel: 'Abbrechen',
  emergency: 'Notstopp',
  failure: 'Nicht alle Inboxen konnten angehalten werden. Prüfe die Ausführung in Minimap.'
}
