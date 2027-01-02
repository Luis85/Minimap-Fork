/**
 * Die Tickets eines Pull Requests in der Detailansicht des Fensters (remote-control/530, 532): derselbe Stand wie am Handy,
 * ohne Plattform. Er liest neu, sobald sich ein Ticket im Board ändert, und im Takt des Handys: Eine Akte, in der ein Agent
 * oder ein Handy verknüpft, meldet dem Fenster niemand.
 */
import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { OutputOf } from '../../../shared/contract/define'
import type { pullRequests } from '../../../shared/contract/pull-requests'
import type { PullTicketsRefusal } from '../../../shared/remote/pull-tickets'
import { api } from '../app/api'
import { useInterval } from './use-dom-event'
import { reportError } from '../errors/report-error'
import { requestClient } from '../pull-requests/client'
import { usePullRequestsStore } from '../stores/pull-requests'
import { useWorkflowStateStore } from '../stores/workflow-state'

/** Wie am Handy. */
const AGAIN_MS = 15_000

export type PrTicketsState = Extract<OutputOf<typeof pullRequests.tickets>, { value: unknown }>['value']

export function usePrTickets(id: () => string) {
  const store = usePullRequestsStore()
  const workflow = useWorkflowStateStore()
  const state = shallowRef<PrTicketsState>()
  /** Der letzte Versuch brachte nichts; was dasteht, bleibt. */
  const failed = ref(false)
  const busy = ref(false)
  const problem = ref<PullTicketsRefusal>()
  let asked = 0

  async function read(): Promise<void> {
    const version = ++asked
    const answer = await requestClient(api)
      .tickets({ id: id() })
      .catch((error: unknown) => {
        reportError('Tickets eines Pull Requests', error)
        return { reason: 'unavailable' as const }
      })
    if (version !== asked) return
    failed.value = 'reason' in answer
    if ('value' in answer) state.value = answer.value
  }
  /** Verknüpft `path` oder löst es. */
  async function change(path: string, link: boolean): Promise<void> {
    if (busy.value) return
    busy.value = true
    problem.value = undefined
    const order = { id: id(), link: link ? [path] : [], unlink: link ? [] : [path] }
    const answer = await requestClient(api)
      .linkTickets(order)
      .catch((error: unknown) => {
        reportError('Tickets verknüpfen', error)
        return { reason: 'failed' as const }
      })
    busy.value = false
    if ('reason' in answer) problem.value = answer.reason
    // Die Liste kennt danach die neue Akte; auch nach einem Nein zeigt sie, was gilt.
    await Promise.all([read(), store.load()])
  }
  watch(
    id,
    () => {
      state.value = undefined
      problem.value = undefined
    },
    { flush: 'sync' }
  )
  watch([id, () => workflow.snapshot, () => store.selected?.tickets], () => void read(), { immediate: true })
  // Ob das Fenster zu sehen ist, meldet Vue nicht: Das fragt erst der Takt.
  useInterval(() => {
    if (!document.hidden && !busy.value) void read()
  }, AGAIN_MS)
  onScopeDispose(() => asked++)
  return { state, failed, busy, problem, change }
}
