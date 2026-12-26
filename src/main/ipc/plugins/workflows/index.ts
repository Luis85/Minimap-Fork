import { workflowsWithContract } from '../../../../shared/plugins/workflows/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const workflowsMain = defineMainPlugin(workflowsWithContract, { routes: () => ({}) })
