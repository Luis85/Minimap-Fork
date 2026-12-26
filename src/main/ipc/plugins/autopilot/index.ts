import { autopilotWithContract } from '../../../../shared/plugins/autopilot/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const autopilotMain = defineMainPlugin(autopilotWithContract, { routes: () => ({}) })
