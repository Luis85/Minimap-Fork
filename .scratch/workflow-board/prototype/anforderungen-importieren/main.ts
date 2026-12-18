// Clickdummy workflow-board/61: der Dialog „Anforderungen importieren“ im Feature Backlog.
// `npm run clickdummy -- workflow-board/anforderungen-importieren`, statisch
// `npm run clickdummy:build -- workflow-board/anforderungen-importieren`. Zustände und Randfälle in zustaende.ts,
// Hash-Links im README. Komponenten nur über `root`, siehe scripts/clickdummy/kit.ts.
import { mountClickdummy } from '@clickdummy/kit'
import { edgeCases, hint, states } from './zustaende'

await mountClickdummy({
  root: () => import('./Entwurf.vue'),
  states,
  // Lastdaten sind der Randfall „Viele Typen“: Für den Import gibt es noch keinen Vertrag, also nichts für den Transport.
  edgeCases,
  hint,
  host: 'darwin',
  language: 'de'
})
