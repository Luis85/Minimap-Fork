import { settingsPlugin } from '../../../../shared/plugins/settings'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const settingsRenderer = defineRendererPlugin(settingsPlugin, { pages: {} })
