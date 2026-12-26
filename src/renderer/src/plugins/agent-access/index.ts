import { agentAccessPlugin } from '../../../../shared/plugins/agent-access'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const agentAccessRenderer = defineRendererPlugin(agentAccessPlugin, { pages: {} })
