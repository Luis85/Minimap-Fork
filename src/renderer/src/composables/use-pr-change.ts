import { nextTick, ref, watch } from 'vue'
import type { PrAction, PrReason } from '../../../shared/pull-requests'
import { usePullRequestsStore } from '../stores/pull-requests'

/**
 * Eine Änderung an einem Pull Request, deren Ablehnung dort steht, wo der Nutzer gehandelt hat, nicht im Kopf der Seite
 * (native-pull-requests/29). `problem` zeigt `PrProblem`; der Fokus kehrt zurück, wenn der gesperrte Knopf ihn verlor.
 */
export function usePrChange() {
  const store = usePullRequestsStore()
  const problem = ref<PrReason>()
  watch(
    () => store.saving || store.loading,
    (busy) => {
      if (busy) problem.value = undefined
    },
    { flush: 'sync' }
  )
  /** `from`: wo der Nutzer gehandelt hat, wenn davor schon auf etwas zu warten war. */
  async function change(action: PrAction, from = document.activeElement) {
    const done = await store.change(action, problem)
    if (done) return true
    // Ohne Grund lief schon etwas anderes.
    problem.value ??= 'busy'
    await nextTick()
    const lost = !document.activeElement || document.activeElement === document.body
    if (lost && from instanceof HTMLElement) from.focus({ preventScroll: true })
    return false
  }
  return { problem, change }
}
