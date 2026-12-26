/** User Feedback für Remote Control. Nur Beispieldaten, kein Zugriff auf GitHub. */
import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./Feedback.vue'),
  states: {
    start: 'Einstieg',
    chat: 'Feedback-Chat',
    frage: 'Rückfrage',
    vorschau: 'Issue prüfen',
    fertig: 'Bestätigung'
  },
  edgeCases: { offline: { label: 'Verbindung beim Senden unterbrochen' }, auth: { label: 'GitHub nicht verbunden' } },
  loadData: () => undefined,
  hint: 'Feedback geben, eine Rückfrage beantworten und den öffentlichen Entwurf prüfen. Alle Aktionen sind simuliert.',
  language: 'de'
})
