export const inboxAlerts = {
  title: 'Minimap · Inbox',
  count: (n: number) => (n === 1 ? 'Ein neuer Hinweis' : n + ' neue Hinweise'),
  delivery: 'Ausgabe',
  enabled: 'Desktop-Benachrichtigungen',
  events: 'Ereignisse',
  kinds: {
    question: 'Fragen an mich',
    decision: 'Entscheidungen',
    approval: 'Freigaben',
    failure: 'Fehlgeschlagene Ausführungen',
    completed: 'Abgeschlossene Aufträge',
    message: 'Neue Nachrichten'
  },
  failed: 'Einstellungen konnten nicht gespeichert werden.'
}
