// Clickdummy sessions/129: ein Statuswort je Lage, in allen Ansichten gleich.
// `npm run clickdummy -- sessions/chat-status`, statisch `npm run clickdummy:build -- sessions/chat-status`.
// Komponenten nur über `root`, siehe scripts/clickdummy/kit.ts.
import { mountClickdummy } from '@clickdummy/kit'
import { edgeCases, hint, states } from './zustaende'

await mountClickdummy({
  root: () => import('./ChatStatus.vue'),
  states,
  edgeCases,
  loadData: () => {},
  hint,
  host: 'win32',
  language: 'de'
})
