import { costsPlugin } from '../../../../shared/plugins/costs'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const costsRenderer = defineRendererPlugin(costsPlugin, { pages: {} })
