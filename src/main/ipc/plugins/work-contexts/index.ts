import { workContextsWithContract } from '../../../../shared/plugins/work-contexts/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const workContextsMain = defineMainPlugin(workContextsWithContract, { routes: () => ({}) })
