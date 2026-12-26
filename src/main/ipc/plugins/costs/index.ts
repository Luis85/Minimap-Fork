import { costsWithContract } from '../../../../shared/plugins/costs/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const costsMain = defineMainPlugin(costsWithContract, { routes: () => ({}) })
