/**
 * Renderer-Teil des Design-Studios (erweiterungen/36): seine Seite und die Liste seines Ribbon-Bereichs (beide erst
 * beim Zeigen geladen), der Zähler des Bereichs, „Im Studio öffnen“ an einem Ticket und der Prüftab für die Prüfspalte (`visual-check`). Weitere Teile
 * (rechte Seitenleiste, Folger, Dialoge) stehen noch im Rahmen des Kerns; sie ziehen in den folgenden Schritten des
 * Tickets hierher.
 */
import { designStudioPlugin } from '../../../../shared/plugins/design-studio'
import TicketStudioHint from '../../components/studio/TicketStudioHint.vue'
import { defineRendererPlugin } from '../define'
import { studioRibbonCount } from './ribbon-count'
import { studioVisualCheck } from './visual-check'

export const designStudioRenderer = defineRendererPlugin(designStudioPlugin, {
  // Das Studio (design-studio/09) gehört erst beim Öffnen zum geladenen Code.
  pages: { studio: { load: () => import('../../components/browser/StudioView.vue') } },
  sidebarLists: { studio: { load: () => import('../../components/studio/StudioPanel.vue') } },
  ribbonCount: { studio: studioRibbonCount },
  // „Im Studio öffnen“ in den Details eines Tickets (vorher im Fuß der Details).
  ticketHints: [TicketStudioHint],
  capabilities: { 'visual-check': studioVisualCheck }
})
