import { terminalWithContract } from '../../../../shared/plugins/terminal/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const terminalMain = defineMainPlugin(terminalWithContract, { routes: () => ({}) })
