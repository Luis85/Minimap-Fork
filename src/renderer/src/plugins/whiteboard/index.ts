import { whiteboardPlugin } from '../../../../shared/plugins/whiteboard'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const whiteboardRenderer = defineRendererPlugin(whiteboardPlugin, { pages: {} })
