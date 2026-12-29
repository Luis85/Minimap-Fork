/** Wie der letzte Auftrag eines Chats am Handy endete, wenn nicht mit einer Antwort. */
export const remoteEnding = {
  failed: 'Auftrag fehlgeschlagen',
  interrupted: 'Auftrag unterbrochen',
  unknown: 'Ausgang unbekannt',
  maybeDone: 'Der Auftrag kann trotzdem ausgeführt sein.',
  goesOn: 'Die nächste Nachricht setzt den Chat fort.',
  /** Nur am Server: Niemand konnte mehr antworten. */
  unanswered: 'Rückfrage abgelehnt: Die Freigabe am Server war beendet.',
  reason: {
    'rate-limited': 'Limit erreicht',
    'signed-out': 'Abgemeldet',
    'step-limit': 'Schrittgrenze erreicht',
    'context-full': 'Kontext voll',
    'output-limit': 'Ausgabe zu groß',
    timeout: 'Agent antwortete zu lange nicht',
    'server-crashed': 'Ollama abgestürzt'
  }
}
