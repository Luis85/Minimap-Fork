import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { ClosingDecision, ContextFacts, HeldDecision } from '../../../shared/work-contexts/events'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { useWorkContextsStore } from './work-contexts'

/**
 * Technische Ereignisse eines Arbeitsstands (M15, Ticket 62; Clickdummy Weg 10). Je Stand die
 * erfassten Fakten und die Antworten auf Abschlussvorschläge. Übernehmen oder Verwerfen des
 * Vorgemerkten und die Antwort auf einen Abschlussvorschlag gehen an den Bestand; erst danach steht
 * der neue Zustand im Editor. Gründe eines Fehlschlags stehen in `useWorkContextsStore().problem`.
 */
export const useWorkContextEventsStore = defineStore('work-context-events', () => {
  const contexts = useWorkContextsStore()
  const facts = shallowRef<Record<string, ContextFacts>>({})
  const busy = ref(false)

  async function load(id: string): Promise<void> {
    try {
      const reply = await api.workContextEvents.facts({ id })
      if ('value' in reply) facts.value = { ...facts.value, [id]: reply.value }
    } catch {
      // Ohne Antwort bleibt der bisher gelesene Stand; das nächste Ereignis liest neu.
    }
  }

  /** Eine Aktion am Stand; abgelehnt oder ohne Antwort zeigt der Editor den Grund. */
  async function act<T>(id: string, work: (valid: () => boolean) => Promise<T>): Promise<T | undefined> {
    const valid = contexts.stillPresent(id)
    busy.value = true
    try {
      return await work(valid)
    } catch {
      if (valid()) contexts.settle({ reason: 'storage' })
      return undefined
    } finally {
      busy.value = false
      if (valid()) await load(id)
    }
  }

  /** „Arbeitsstand aktualisieren“: dieselbe Prüfung wie die Automatik, ohne Modellaufruf. */
  const refresh = (id: string) =>
    act(id, async (valid) => {
      const reply = await api.workContextEvents.refresh({ id })
      return valid() && !!contexts.settle(reply)
    })

  const settleHeld = (id: string, decision: HeldDecision) =>
    act(id, async (valid) => {
      const reply = await api.workContextEvents.settleHeld({ id, decision })
      return valid() && !!contexts.show(contexts.settle(reply))
    })

  const answerClosing = (id: string, cause: string, decision: ClosingDecision) =>
    act(id, async (valid) => {
      const reply = await api.workContextEvents.answerClosing({ id, cause, decision })
      return valid() && !!contexts.show(contexts.settle(reply))
    })

  const follow = followOnce(() => [
    api.workContextEvents.onChanged(({ id }) => {
      if (facts.value[id]) void load(id)
    })
  ])

  return { facts, busy, load, refresh, settleHeld, answerClosing, follow }
})
