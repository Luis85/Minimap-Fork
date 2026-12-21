export const inboxBackground = {
  status: (roots: number, running: number, paused: number) =>
    'Minimap · Inbox · ' + roots + ' aktiv · ' + running + ' in Arbeit · ' + paused + ' pausiert',
  stop: 'Alle Inboxen anhalten …',
  confirm: 'Alle Inboxen anhalten und laufende Aufträge stoppen?',
  cancel: 'Abbrechen',
  /** In der Rückfrage beim Beenden der App: Diese Turns enden mit ihr. */
  closing: (count: number) => (count === 1 ? '1 Inbox-Turn wird beendet.' : `${count} Inbox-Turns werden beendet.`),
  emergency: 'Notstopp',
  failure: 'Nicht alle Inboxen konnten angehalten werden. Prüfe die Ausführung in Minimap.'
}
