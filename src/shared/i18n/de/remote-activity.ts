/** Was der Rechner über die Handlungen eines gekoppelten Geräts zeigt (agenten-zugriff/62). */
export const remoteActivity = {
  lastSeen: 'Zuletzt gesehen',
  lastAction: 'Letzte erfolgreiche Aktion',
  recentActions: 'Letzte Aktionen',
  activitySession: 'Session',
  multipleActivitySessions: 'Mehrere Sessions',
  noActivitySession: 'Ohne Session',
  activityCount: (count: number) => `${count}-mal`,
  activityResult: { ok: 'Ausgeführt', expired: 'Verfallen', denied: 'Abgewiesen', failed: 'Fehlgeschlagen' },
  activityOperation: {
    'sessions.send': 'Auftrag senden',
    'sessions.steer': 'Auftrag lenken',
    'sessions.interrupt': 'Lauf unterbrechen',
    'sessions.answer': 'Anfrage beantworten',
    'sessions.start': 'Session starten',
    'remote.input': 'Terminaleingabe'
  },
  never: 'Noch nie',
  activityWriteFailed: 'Derzeit wird nichts protokolliert. Aufträge sind weiterhin möglich.',
  activityUnavailable: 'Aktivität nicht verfügbar'
}
