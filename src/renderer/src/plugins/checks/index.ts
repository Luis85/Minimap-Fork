/** Renderer-Teil der Checks (checks/08): die Seite der Laufzeiten. Die Läufe selbst stehen bei den Workflows. */
import { checksPlugin } from '../../../../shared/plugins/checks'
import { defineRendererPlugin } from '../define'

export const checksRenderer = defineRendererPlugin(checksPlugin, {
  pages: { checkDurations: { load: () => import('../../components/checks/CheckDurations.vue') } }
})
