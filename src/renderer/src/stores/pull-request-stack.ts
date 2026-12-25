/**
 * Der Stapel eines Rechners in der Ansicht „Autopiloten“ (workflows/90): die Zeilen und alles, was sich an ihnen ändern
 * lässt. Geschrieben wird nur im Ordner dieses Fensters; was sich ändert, kommt als neuer Stand zurück.
 */
import { computed, ref, shallowReactive, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { followValue } from '../../../shared/contract/follow-value'
import type { ClaimReason, ClaimStand } from '../../../shared/pull-request-claim'
import type { PrReason } from '../../../shared/pull-requests'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { requestClient } from '../pull-requests/client'
import { stackOf, type ForeignRow, type StackRow } from '../pull-requests/stack'
import { useWorkflowRunsStore } from './workflow-runs'

/** Warum eine Änderung nicht ging: am Anspruch oder am Label. */
export type StackProblem =
  | { readonly kind: 'claim'; readonly pull: number; readonly reason: ClaimReason | 'stale' }
  | { readonly kind: 'fastlane'; readonly pull: number; readonly reason: PrReason }

export const usePullRequestStackStore = defineStore('pull-request-stack', () => {
  const runs = useWorkflowRunsStore()
  const stands = shallowRef<readonly ClaimStand[]>([])
  const problem = ref<StackProblem>()
  /** Die Zeilen, an denen gerade etwas geschrieben wird. */
  const pending = shallowReactive(new Set<string>())
  const stack = computed(() => stackOf(runs.stack?.works ?? [], stands.value))
  /** Die Ansprüche dieses Ordners sind einmal gelesen. */
  const read = computed(() => stands.value.some(({ own, repository }) => own && repository !== undefined))

  const follow = followOnce(() => {
    const client = requestClient(api)
    return [
      followValue(client.onClaimsChanged, client.claims, (next) => (stands.value = next), {
        onError: () => (stands.value = [])
      })
    ]
  })

  async function write(key: string, change: () => Promise<StackProblem | undefined>): Promise<void> {
    if (pending.has(key)) return
    pending.add(key)
    problem.value = undefined
    try {
      problem.value = await change()
    } finally {
      pending.delete(key)
    }
  }

  const release = ({ key, repository }: StackRow | ForeignRow, { number, tag }: ForeignRow['claim']) =>
    write(key, async () => {
      if (!repository) return undefined
      const reply = await requestClient(api)
        .releaseClaim({ repository, number, tag })
        .catch(() => ({ reason: 'unavailable' as const }))
      return 'reason' in reply ? { kind: 'claim', pull: number, reason: reply.reason } : undefined
    })

  const setFastlane = ({ key, repository, pull }: StackRow, on: boolean) =>
    write(key, async () => {
      if (!repository || pull === undefined) return undefined
      const reply = await requestClient(api)
        .setFastlane({ repository, number: pull, on })
        .catch(() => ({ reason: 'unavailable' as const }))
      return 'reason' in reply ? { kind: 'fastlane', pull, reason: reply.reason } : undefined
    })

  return { stack, read, problem, pending, follow, release, setFastlane }
})
