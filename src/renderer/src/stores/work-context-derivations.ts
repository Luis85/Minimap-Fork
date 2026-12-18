import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { DerivationView } from '../../../shared/work-contexts/derivations'
import type { WorkContextAccess } from '../../../shared/work-contexts/model'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

type Problem = Exclude<WorkContextAccess<never>, { value: never }>

/**
 * Abgeleitete Dokumente des geöffneten Stands (M15, Ticket 64). Der Zustand jeder Ableitung kommt aus
 * dem Hauptprozess nach den heutigen Rechten; deshalb liest der Store nach jeder Aktion neu. Freigeben
 * nennt die Prüfsumme des gezeigten Texts, damit nur genau dieser freigegeben wird.
 */
export const useWorkContextDerivationsStore = defineStore('work-context-derivations', () => {
  const id = ref<string>()
  const items = shallowRef<DerivationView[]>([])
  const problem = shallowRef<Problem | null>(null)
  const busy = ref(false)
  const safe = async <T>(reply: Promise<T>): Promise<T | { reason: 'storage' }> =>
    (await reply.catch(() => undefined)) ?? { reason: 'storage' }

  async function load(next: string): Promise<void> {
    if (id.value !== next) items.value = []
    id.value = next
    const reply = await safe(api.workContextDerivations.list({ id: next }))
    if (id.value !== next) return
    items.value = 'value' in reply ? reply.value : []
    problem.value = 'value' in reply ? null : reply
  }
  async function settle(context: string, reply: Promise<WorkContextAccess<unknown>>): Promise<boolean> {
    busy.value = true
    try {
      const done = await safe(reply)
      await load(context)
      // Der Grund der Aktion geht dem des Neulesens vor.
      if (!('value' in done)) problem.value = done
      return 'value' in done
    } finally {
      busy.value = false
    }
  }
  /** Ein lokaler Überblick zum Lesen; mit `replace` neu erstellt an Stelle der alten Ableitung. */
  const overview = (context: string, replace?: string) =>
    settle(context, api.workContextDerivations.overview({ id: context, purpose: 'read', ...(replace && { replace }) }))
  const redact = (context: string, derivationId: string, text: string) =>
    settle(context, api.workContextDerivations.redact({ id: context, derivationId, text }))
  const release = (context: string, item: DerivationView) =>
    settle(context, api.workContextDerivations.release({ id: context, derivationId: item.id, digest: item.digest }))
  const discard = (context: string, derivationId: string) =>
    settle(context, api.workContextDerivations.discard({ id: context, derivationId }))

  /** Neue Fassungen, Rechte, Freigaben und Zustände ändern Zustand und Sperre: neu lesen. */
  const reload = (changed: string) => void (changed === id.value && load(changed))
  const follow = followOnce(() => [
    api.workContexts.onChanged(({ id: changed }) => reload(changed)),
    api.workContexts.onAccessChanged(({ id: changed }) => reload(changed)),
    api.workContexts.onStructureChanged(({ id: changed }) => reload(changed)),
    api.workContexts.onLifecycleChanged(({ id: changed }) => reload(changed)),
    // Eine gelöschte Quelle entfernt abhängige Ableitungen auch hier (Ticket 72).
    api.workContextDeletion.onDeleted(({ id: gone }) => void (id.value && id.value !== gone && load(id.value)))
  ])

  return { items, problem, busy, load, overview, redact, release, discard, follow }
})
