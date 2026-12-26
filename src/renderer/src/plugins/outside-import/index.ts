import { outsideImportPlugin } from '../../../../shared/plugins/outside-import'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const outsideImportRenderer = defineRendererPlugin(outsideImportPlugin, { pages: {} })
