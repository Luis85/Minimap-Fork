import { boardPlugin } from '../../../../shared/plugins/board'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const boardRenderer = defineRendererPlugin(boardPlugin, { pages: {} })
