import { agentAccessWithContract } from '../../../../shared/plugins/agent-access/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const agentAccessMain = defineMainPlugin(agentAccessWithContract, { routes: () => ({}) })
