import { previewWithContract } from '../../../../shared/plugins/preview/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const previewMain = defineMainPlugin(previewWithContract, { routes: () => ({}) })
