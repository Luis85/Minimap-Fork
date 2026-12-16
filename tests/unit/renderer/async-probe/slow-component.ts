/**
 * Eine verzögert geladene Komponente, wie sie `defineAsyncComponent` lädt: Ihr Modul wartet erst und lädt dann ein
 * weiteres. Endet der Test vorher, endete das zweite Laden ohne `setup-dom.ts` nach dem Abbau der Umgebung
 * (technik/249: „Cannot load … after the environment was torn down“).
 */
import { setTimeout as wait } from 'node:timers/promises'

await wait(50)
const { Inner } = await import('./inner-component')

export default Inner
