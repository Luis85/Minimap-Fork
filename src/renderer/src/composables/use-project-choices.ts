import { computed, watch } from 'vue'
import { filterFields } from '../../../shared/workflows/trigger-events'
import type { ProjectChoices } from '../workflows/event-names'
import { usePullRequestsStore } from '../stores/pull-requests'
import { useWorkflowStateStore } from '../stores/workflow-state'

/**
 * Die Werte, die das Projekt für den Filter eines Ereignisses kennt (workflows/75): die Spalten des Boards und die Labels
 * seiner Pull Requests. Pull Requests liest es erst, wenn das Ereignis nach einem Label filtert.
 */
export function useProjectChoices(event: () => string) {
  const board = useWorkflowStateStore()
  const requests = usePullRequestsStore()
  watch(
    () => filterFields(event()).some(({ project }) => project === 'labels'),
    (needed) => {
      if (needed && !requests.snapshot && !requests.loading) void requests.load()
    },
    { immediate: true }
  )
  return computed((): ProjectChoices => {
    const labels = new Set(requests.items.flatMap((item) => item.github?.labels ?? []))
    return {
      columns: (board.config?.columns ?? []).map(({ id, title }) => ({ value: id, label: title })),
      labels: [...labels].sort((a, b) => a.localeCompare(b)).map((value) => ({ value, label: value }))
    }
  })
}
