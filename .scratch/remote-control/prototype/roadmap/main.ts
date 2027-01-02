// Clickdummy remote-control/569: die Roadmap als dritte Ansicht im Backlog am Handy, nur lesend.
// Gebaut mit `node .scratch/remote-control/prototype/roadmap/build.mjs`: Nuxt UI der Handyseite kennt die Werkbank nicht.
import { mountClickdummy } from '@clickdummy/kit'

await mountClickdummy({
  root: () => import('./Roadmap.vue'),
  states: {
    roadmap: 'Roadmap',
    release: 'Nächstes Release offen',
    vorhaben: 'Vorhaben offen',
    arbeit: 'Ansicht „Arbeit“, zum Umschalten'
  },
  edgeCases: {
    ruhig: { label: 'Andere Wahl: nur zeigen, was abweicht' },
    zahlen: { label: 'Andere Wahl: Zahlen statt Wort in der Liste' },
    'ohne-release': { label: 'Kein Release geplant' },
    fehlt: { label: 'Datei fehlt' },
    unlesbar: { label: 'Datei nicht lesbar' }
  },
  loadData: () => undefined,
  hint: 'Links oben die Ansicht wechseln. Ein Tipp auf ein Vorhaben zeigt, warum es da ist und wann es fertig ist. „Nicht“ klappt auf. Inhalt: die Roadmap aus Fork #51.',
  language: 'de'
})
