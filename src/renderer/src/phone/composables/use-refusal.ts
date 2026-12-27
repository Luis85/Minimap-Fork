/** Warum die letzte Eingabe in einem Chat nicht ankam oder kein neuer aus ihm begann, als Satz. */
import { computed, type Ref } from 'vue'
import type { Delivery } from '../api/sessions'
import type { StartProblem } from '../api/starts'
import { startProblemText } from '../start/start-choice'
import { useRemoteText } from './use-remote-text'

export function useRefusal(
  unstarted: () => StartProblem | undefined,
  refused: Readonly<Ref<Exclude<Delivery, 'done'> | undefined>>
) {
  const t = useRemoteText()
  return computed(() => {
    const problem = unstarted()
    if (problem) return startProblemText(problem, t.value)
    // Dass die Verbindung fehlt oder der Rechner etwas nicht anbietet, sagt schon der Rahmen.
    if (!refused.value || refused.value === 'offline' || refused.value === 'not-served') return undefined
    return { ...t.value.inputRefused, stale: t.value.stale, unconfirmed: t.value.refused }[refused.value]
  })
}
