import { terminalPlugin } from '../../../../shared/plugins/terminal'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const terminalRenderer = defineRendererPlugin(terminalPlugin, { pages: {} })
