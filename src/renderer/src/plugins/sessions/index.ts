import { sessionsPlugin } from '../../../../shared/plugins/sessions'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const sessionsRenderer = defineRendererPlugin(sessionsPlugin, { pages: {} })
