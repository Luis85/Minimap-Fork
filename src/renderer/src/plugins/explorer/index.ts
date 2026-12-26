import { explorerPlugin } from '../../../../shared/plugins/explorer'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const explorerRenderer = defineRendererPlugin(explorerPlugin, { pages: {} })
