import { boardWithContract } from '../../../../shared/plugins/board/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const boardMain = defineMainPlugin(boardWithContract, { routes: () => ({}) })
