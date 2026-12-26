/** Bedienentwurf von #385. Keine echten Chats oder Git-Schreibzugriffe. */
import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./Gedanken.vue'),
  states: { liste: 'Liste', karte: 'Karte' },
  edgeCases: {
    anfang: { label: 'Nur der erste Chat' },
    lang: { label: 'Lange Titel' },
    ziel: { label: 'Geänderte Git-Basis bei #385' }
  },
  hint: 'Einen Zettel öffnen, einen Chat oder PR abzweigen und zur Karte wechseln. Zwei Finger oder das Mausrad zoomen. Mit „Alles zeigen“ passt der Baum ins Bild. Alle Änderungen bleiben im Beispiel.',
  loadData: () => undefined,
  language: 'de'
})
