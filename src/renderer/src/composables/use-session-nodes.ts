import { computed, type Ref } from 'vue'
import type { Session } from '../../../shared/session'
import { sessionTree } from '../sessions/session-tree'
import { titleOf } from '../sessions/status'
import { useSessionsStore } from '../stores/sessions'
import { useShellsStore } from '../stores/shells'
import { useSessionFilters } from '../stores/session-filters'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useMessages } from './use-i18n'
import { useNow } from './use-now'

/** Erst den sichtbaren Bestand auswählen, dann den Baum mit seinen Ticketbeziehungen bilden. */
export function useSessionNodes(query: Ref<string>) {
  const store = useSessionsStore()
  const filters = useSessionFilters()
  const board = useWorkflowStateStore()
  const shells = useShellsStore()
  const now = useNow()
  const t = useMessages()
  return computed(() =>
    sessionTree<Session>(
      {
        sessions: (store.sessions ?? []).filter(filters.accepts),
        tickets: board.tickets,
        features: board.features,
        titleOf,
        shells: shells.shells
          .filter(filters.acceptsShell)
          .map(({ id, state, agent }) => ({
            id,
            title: shells.titleOf(id),
            ended: state !== 'open',
            ...(agent && { agent })
          })),
        query: query.value,
        now: now.value
      },
      { loose: t.value.sidebar.loose, hosted: t.value.sidebar.hosted, terminals: t.value.sidebar.shells.group }
    )
  )
}
