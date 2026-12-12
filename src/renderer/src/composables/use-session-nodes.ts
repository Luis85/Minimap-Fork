import { computed, type Ref } from 'vue'
import type { Session } from '../../../shared/session'
import { sessionTree, type TreeInput } from '../sessions/session-tree'
import { titleOf } from '../sessions/status'
import { useSessionsStore } from '../stores/sessions'
import { useSessionFilters } from '../stores/session-filters'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useMessages } from './use-i18n'
import { useNow } from './use-now'

/** Erst den sichtbaren Bestand auswählen, dann den Baum mit seinen Ticketbeziehungen bilden. */
export function useSessionNodes(query: Ref<string>, terminalRows: () => TreeInput<Session>['shells']) {
  const store = useSessionsStore()
  const filters = useSessionFilters()
  const board = useWorkflowStateStore()
  const now = useNow()
  const t = useMessages()
  return computed(() =>
    sessionTree<Session>(
      {
        sessions: (store.sessions ?? []).filter(filters.accepts),
        tickets: board.tickets,
        features: board.features,
        titleOf,
        shells: terminalRows(),
        query: query.value,
        now: now.value
      },
      { loose: t.value.sidebar.loose, hosted: t.value.sidebar.hosted, terminals: t.value.sidebar.shells.group }
    )
  )
}
