import { accountsPlugin } from '../../../../shared/plugins/accounts'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const accountsRenderer = defineRendererPlugin(accountsPlugin, { pages: {} })
