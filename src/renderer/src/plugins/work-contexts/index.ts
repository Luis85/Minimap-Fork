import { workContextsPlugin } from '../../../../shared/plugins/work-contexts'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const workContextsRenderer = defineRendererPlugin(workContextsPlugin, { pages: {} })
