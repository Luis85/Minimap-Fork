import { sessionsWithContract } from '../../../../shared/plugins/sessions/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const sessionsMain = defineMainPlugin(sessionsWithContract, { routes: () => ({}) })
