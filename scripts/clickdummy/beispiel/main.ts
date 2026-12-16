// Das Beispiel der Clickdummy-Werkbank (technik/249): `npm run clickdummy -- beispiel`. So beginnt jeder Clickdummy
// unter .scratch/<bereich>/prototype/<thema>/main.ts; Komponenten nur über `root`, siehe ../kit.ts.
import { mountClickdummy } from '@clickdummy/kit'
import { beispielDaten } from './daten'

await mountClickdummy({ root: () => import('./BeispielSeite.vue'), data: beispielDaten, language: 'de' })
