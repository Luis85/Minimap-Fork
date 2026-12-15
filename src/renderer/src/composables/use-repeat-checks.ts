import { computed, reactive, watch } from 'vue'
import { repeatInput, repeatOptions, repetitions, studioTarget } from '../../../shared/workflow/repeat-check'
import type { Ticket } from '../../../shared/workflow/model'
import type { ReviewOptions } from '../../../shared/workflow/review-overview'
import type { TicketChanges } from './use-ticket-changes'
import { api } from '../app/api'
import { useWorkflowRunsStore } from '../stores/workflow-runs'
import { useBrowserTabsStore } from '../stores/browser-tabs'
import { useViewStore } from '../stores/view'

export function useRepeatChecks(
  props: { ticket: Ticket; options?: ReviewOptions | undefined },
  changes: TicketChanges
) {
  const runs = useWorkflowRunsStore()
  const view = useViewStore()
  const tabs = useBrowserTabsStore()
  const errors = reactive(new Map<number, 'denied' | 'changed' | 'unavailable'>())
  const pending = reactive(new Set<number>())
  const results = computed(() => repetitions(props.ticket, runs.items))
  const options = computed(() => {
    const result = repeatOptions(props.ticket, results.value.values(), props.options)
    if (pending.size) result.findings = [...(result.findings ?? []), 'running']
    return result
  })
  const head = computed(() => (changes.details?.uncommitted?.length === 0 ? changes.details.head : null))
  let generation = 0
  watch([() => props.ticket.path, () => props.ticket.hash], () => {
    generation++
    pending.clear()
    errors.clear()
  })
  function running(index: number) {
    return pending.has(index) || results.value.get(index)?.outcome === 'running'
  }
  async function repeat(index: number) {
    if (running(index)) return
    const input = repeatInput(props.ticket, index, head.value)
    if (!input) return
    const request = generation
    pending.add(index)
    errors.delete(index)
    const result = await runs.repeat(input)
    if (request !== generation) return
    pending.delete(index)
    if ('reason' in result)
      errors.set(index, result.reason === 'denied' ? 'denied' : result.reason === 'changed' ? 'changed' : 'unavailable')
  }
  async function open(index: number) {
    const ref = props.ticket.criteria[index]?.plan?.reference
    const request = generation
    errors.delete(index)
    try {
      if (ref?.kind === 'studio') {
        const state = await api.studioCheck.show()
        if (request !== generation) return
        const tab = studioTarget(state, props.ticket.sessions, Date.now())
        if (!tab || !tabs.tabs.some((item) => item.check && item.id === tab)) return errors.set(index, 'denied')
        await view.navigate([{ type: 'park' }, { type: 'page', kind: 'studio' }])
        await tabs.activate(tab)
      } else if (ref?.kind === 'workflow') {
        const doc = await api.workflows.version({ id: ref.id, version: ref.version })
        if (request !== generation) return
        if ('reason' in doc || doc.definition.id !== ref.id || doc.definition.version !== ref.version)
          return errors.set(index, 'changed')
        await view.navigate({ type: 'workflows', definition: doc.file })
      }
    } catch {
      if (generation === request) errors.set(index, 'unavailable')
    }
  }
  return reactive({ options, results, running, repeat, open, head, errors })
}
export type RepeatChecks = ReturnType<typeof useRepeatChecks>
