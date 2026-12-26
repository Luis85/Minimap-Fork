import { workflowsPlugin } from '../../../../shared/plugins/workflows'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const workflowsRenderer = defineRendererPlugin(workflowsPlugin, { pages: {} })
