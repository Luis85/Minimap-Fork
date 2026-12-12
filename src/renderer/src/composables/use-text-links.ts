import type { TextLinks } from '../search/sources/text'
import { useViewStore } from '../stores/view'
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useOpenFile } from './use-open-file'

/**
 * Board und Hauptbereich für die Quelle „Text“ (suche/06): Tickets erkennen und
 * öffnen, Dateien an der Zeile öffnen. Die Suche lädt das erst bei der ersten
 * Textsuche nach (`use-search-sources.ts`), dann ist Pinia schon da.
 */
export function textLinks(): TextLinks {
  const view = useViewStore()
  const workflow = useWorkflowStateStore()
  const navigation = useWorkflowNavigationStore()
  const openFile = useOpenFile()
  return {
    ticketOf: (path) => {
      const ticket = workflow.tickets.find((one) => one.path === path)
      if (!ticket) return undefined
      const feature = workflow.features.find(({ id }) => id === ticket.feature)
      return { number: ticket.number, title: ticket.title, feature: feature?.title ?? ticket.feature }
    },
    // Daneben ohne Zeile: `showFileBeside` kennt keinen Sprung.
    showFile: (path, target, mode) => (mode === 'beside' ? view.showFileBeside(path) : void openFile(path, target)),
    openTicket: (path) => navigation.openTicket(path)
  }
}
