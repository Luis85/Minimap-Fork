import { explorerWithContract } from '../../../../shared/plugins/explorer/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const explorerMain = defineMainPlugin(explorerWithContract, { routes: () => ({}) })
