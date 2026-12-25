import { previewPlugin } from '../../../../shared/plugins/preview'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const previewRenderer = defineRendererPlugin(previewPlugin, { pages: {} })
