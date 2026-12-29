/** Die offenen Bitten der Agenten um eine Freigabe (checks/11), für die Inbox, ihren Zähler und die Ansicht der Workflows. */
import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { DecidedRequest, GrantRequest } from '../../../shared/workflows/grant-requests'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

/** `gone`: nicht mehr offen; `changed`: Sie zeigt jetzt etwas anderes. */
export type DecideProblem = 'gone' | 'changed' | 'failed'

export const useWorkflowGrantRequestsStore = defineStore('workflow-grant-requests', () => {
  const items = shallowRef<readonly GrantRequest[]>([])
  const busy = ref(false)
  let latest = 0

  /** Lässt sich die Liste nicht lesen, bleibt die letzte stehen; entscheiden prüft ohnehin neu. */
  async function refresh(): Promise<void> {
    const ticket = ++latest
    const answer = await api.workflowRuns.requests().catch(() => undefined)
    if (ticket === latest && answer && 'requests' in answer) items.value = answer.requests
  }
  const follow = followOnce(() => {
    void refresh()
    return [api.workflowRuns.onChanged(({ part }) => void (part === 'requests' && refresh()))]
  })

  async function decide(decided: DecidedRequest): Promise<DecideProblem | undefined> {
    if (busy.value) return 'failed'
    busy.value = true
    try {
      const answer = await api.workflowRuns.decide(decided).catch(() => ({ reason: 'unavailable' as const }))
      await refresh()
      if (!('reason' in answer)) return undefined
      if (answer.reason === 'missing') return 'gone'
      return answer.reason === 'changed' ? 'changed' : 'failed'
    } finally {
      busy.value = false
    }
  }
  return { items, busy, follow, refresh, decide }
})
