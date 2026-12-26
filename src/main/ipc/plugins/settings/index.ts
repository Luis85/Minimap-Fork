import { settingsWithContract } from '../../../../shared/plugins/settings/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const settingsMain = defineMainPlugin(settingsWithContract, { routes: () => ({}) })
