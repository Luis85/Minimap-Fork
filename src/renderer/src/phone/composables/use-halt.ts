/**
 * „Unterbrechen“, während eine Nachricht wartet (remote-control/251): Sie geht danach von selbst ab. Damit das niemanden
 * überrascht, fragt die Seite dann einmal nach und bietet an, sie zurückzunehmen. Sonst gilt der Tipp sofort.
 */
import { computed, ref } from 'vue'
import type { RemoteView } from '../../../../shared/remote'

export function useHalt(view: () => RemoteView | undefined, interrupt: (runId: string) => unknown) {
  /** Der Lauf, den jemand unterbrechen wollte; endet er vorher, ist die Frage vorbei. */
  const asked = ref<string>()
  /** Was danach abginge; was festhängt, geht nicht. */
  const next = computed(() => {
    const { waiting, runId } = view() ?? {}
    return runId && waiting && !waiting.paused ? { runId, message: waiting.messages[0] } : undefined
  })
  const halting = computed(() => (next.value?.runId === asked.value ? next.value?.message : undefined))
  function halt(): void {
    const runId = view()?.runId
    if (!runId) return
    if (next.value?.message) asked.value = runId
    else interrupt(runId)
  }
  function confirm(): void {
    if (asked.value) interrupt(asked.value)
    asked.value = undefined
  }
  return { halting, halt, confirm, cancel: () => void (asked.value = undefined) }
}
