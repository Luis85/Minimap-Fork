import { computed } from 'vue'
import type { Session } from '../../../shared/session'
import { flatSessionList } from '../sessions/session-flat-list'
import { sessionTree, type TreeInput } from '../sessions/session-tree'
import { titleOf } from '../sessions/status'
import { useSessionsStore } from '../stores/sessions'
import { useSessionFilters } from '../stores/session-filters'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useMessages } from './use-i18n'
import { useNow } from './use-now'

/**
 * Erst den sichtbaren Bestand auswählen, dann den Baum mit seinen Ticketbeziehungen bilden,
 * gruppiert oder ohne Gruppierung als flache Liste (app-rahmen/73).
 */
export function useSessionNodes(terminalRows: () => TreeInput<Session>['shells']) {
  const store = useSessionsStore()
  const filters = useSessionFilters()
  const board = useWorkflowStateStore()
  const now = useNow()
  const t = useMessages()
  return computed(() =>
    (filters.grouping === 'flat' ? flatSessionList<Session> : sessionTree<Session>)(
      {
        sessions: (store.sessions ?? []).filter(filters.accepts),
        tickets: board.tickets,
        features: board.features,
        titleOf,
        shells: terminalRows(),
        now: now.value,
        // Wer „beendet“ wählt, sieht die beendeten gleich, ohne Zeile „n beendet“ (app-rahmen/72).
        foldEnded: !filters.selection.status?.includes('ended')
      },
      { loose: t.value.sidebar.loose, hosted: t.value.sidebar.hosted, terminals: t.value.sidebar.shells.group }
    )
  )
}
