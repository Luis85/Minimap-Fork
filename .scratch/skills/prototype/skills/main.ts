// Clickdummy „Skills bearbeiten und verwalten“ (skills/04): `npm run clickdummy -- skills/skills`, statisch
// `npm run clickdummy:build -- skills/skills`. Zustände und Randfälle in zustaende.ts, Komponenten nur über `root`.
import { mountClickdummy } from '@clickdummy/kit'
import { edgeCases, hint, states } from './zustaende'

await mountClickdummy({
  root: () => import('./Skills.vue'),
  states,
  edgeCases,
  hint,
  // Die Lastdaten stehen in modell.ts; hier nur angemeldet, damit `#last` schaltet.
  loadData: () => undefined,
  host: 'darwin',
  language: 'de'
})
