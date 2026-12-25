import { outsideImportWithContract } from '../../../../shared/plugins/outside-import/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const outsideImportMain = defineMainPlugin(outsideImportWithContract, { routes: () => ({}) })
