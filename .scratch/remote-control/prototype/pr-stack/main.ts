/** Bedienentwurf von #385. Keine echten Chats oder Git-Schreibzugriffe. */
import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./Gedanken.vue'),
  states: { liste: 'Liste', karte: 'Karte' },
  edgeCases: {
    pfad: { label: 'Langer Pfad bis zu den Querverweisen' },
    anfang: { label: 'Nur der erste Chat' },
    lang: { label: 'Lange Titel' },
    ziel: { label: 'Geänderte Git-Basis bei #385' }
  },
  hint: 'Oben den Gedankenpfad öffnen und zu einem früheren Zettel springen. Auf der Karte mit „Nur Pfad“ Seitenzweige ausblenden. Zwei Finger oder das Mausrad zoomen. Mit „Alles zeigen“ passt der Baum ins Bild. Alle Änderungen bleiben im Beispiel.',
  loadData: () => undefined,
  language: 'de'
})
