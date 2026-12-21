/**
 * Renderer-Teil des Design-Studios (erweiterungen/36): seine Seite und die Liste seines Ribbon-Bereichs (beide erst
 * beim Zeigen geladen), der Zähler des Bereichs, die Stores, die folgen, die Dialoge, „Im Studio öffnen“ an einem
 * Ticket und der Prüftab für die Prüfspalte (`visual-check`). Die rechte Seitenleiste im Studio steht noch im Rahmen
 * des Kerns (`RightSidebarContent.vue`).
 */
import { designStudioPlugin } from '../../../../shared/plugins/design-studio'
import StudioDialogs from '../../components/studio/StudioDialogs.vue'
import TicketStudioHint from '../../components/studio/TicketStudioHint.vue'
import { defineRendererPlugin } from '../define'
import { studioFollowers } from './followers'
import { studioRibbonCount } from './ribbon-count'
import { studioVisualCheck } from './visual-check'

export const designStudioRenderer = defineRendererPlugin(designStudioPlugin, {
  // Das Studio (design-studio/09) gehört erst beim Öffnen zum geladenen Code.
  pages: { studio: { load: () => import('../../components/browser/StudioView.vue') } },
  sidebarLists: { studio: { load: () => import('../../components/studio/StudioPanel.vue') } },
  ribbonCount: { studio: studioRibbonCount },
  followers: studioFollowers,
  // Dev-URL, Session zuordnen und die Dialoge der Designsysteme.
  dialogs: [StudioDialogs],
  // „Im Studio öffnen“ in den Details eines Tickets (vorher im Fuß der Details).
  ticketHints: [TicketStudioHint],
  capabilities: { 'visual-check': studioVisualCheck }
})
