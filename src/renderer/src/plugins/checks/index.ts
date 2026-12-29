/** Renderer-Teil der Checks (checks/04): noch ohne eigene Ansicht. Ihre Läufe stehen bei den Workflows. */
import { checksPlugin } from '../../../../shared/plugins/checks'
import { defineRendererPlugin } from '../define'

export const checksRenderer = defineRendererPlugin(checksPlugin, { pages: {} })
