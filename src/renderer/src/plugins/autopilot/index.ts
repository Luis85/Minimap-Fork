import { autopilotPlugin } from '../../../../shared/plugins/autopilot'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const autopilotRenderer = defineRendererPlugin(autopilotPlugin, { pages: {} })
