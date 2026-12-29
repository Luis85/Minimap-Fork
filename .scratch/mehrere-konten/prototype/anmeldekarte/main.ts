// Clickdummy mehrere-konten/25: eine Anmeldekarte für alle Abos, in Einstellungen, Startdialog, Chat und auf dem Handy.
// `npm run clickdummy -- mehrere-konten/anmeldekarte`, statisch `npm run clickdummy:build -- mehrere-konten/anmeldekarte`.
// Zustände und Randfälle in zustaende.ts, Hash-Links im README. Komponenten nur über `root`, siehe scripts/clickdummy/kit.ts.
import { mountClickdummy } from '@clickdummy/kit'
import { edgeCases, hint, states } from './zustaende'

await mountClickdummy({
  root: () => import('./Rahmen.vue'),
  states,
  edgeCases,
  hint,
  host: 'linux',
  language: 'de'
})
