import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { DerivationView } from '../../../shared/work-contexts/derivations'
import type { WorkContextAccess } from '../../../shared/work-contexts/model'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { onContextChanges, orStorage as safe, type ContextProblem as Problem } from '../work-contexts/store-parts'
import { useWorkContextsStore } from './work-contexts'

/**
 * Abgeleitete Dokumente des geöffneten Stands (M15, Ticket 64). Der Zustand jeder Ableitung kommt aus
 * dem Hauptprozess nach den heutigen Rechten; deshalb liest der Store nach jeder Aktion neu. Freigeben
 * nennt die Prüfsumme des gezeigten Texts, damit nur genau dieser freigegeben wird.
 */
export const useWorkContextDerivationsStore = defineStore('work-context-derivations', () => {
  const contexts = useWorkContextsStore()
  const id = ref<string>()
  const items = shallowRef<DerivationView[]>([])
  const problem = shallowRef<Problem | null>(null)
  const busy = ref(false)
  let latest: symbol | undefined

  async function load(next: string): Promise<void> {
    const request = Symbol()
    latest = request
    if (id.value !== next) items.value = []
    id.value = next
    const reply = await safe(api.workContextDerivations.list({ id: next }))
    if (id.value !== next || latest !== request) return
    items.value = 'value' in reply ? reply.value : []
    problem.value = 'value' in reply ? null : reply
  }
  async function settle(context: string, reply: Promise<WorkContextAccess<unknown>>): Promise<boolean> {
    const valid = contexts.stillPresent(context)
    const shown = id.value
    busy.value = true
    try {
      const done = await safe(reply)
      if (!valid() || id.value !== shown) return false
      await load(context)
      if (!valid() || id.value !== context) return false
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
  /** Gesperrt bis geprüft (S-38): Dieselbe Freigabe bestätigt dann auch die unklare Herkunft. */
  const release = (context: string, item: DerivationView) =>
    settle(
      context,
      api.workContextDerivations.release({
        id: context,
        derivationId: item.id,
        digest: item.digest,
        ...(item.status.state === 'unconfirmed' && { confirmOrigin: true as const })
      })
    )
  const discard = (context: string, derivationId: string) =>
    settle(context, api.workContextDerivations.discard({ id: context, derivationId }))

  /** Die Löschbestätigung und die Meldung anderer Fenster räumen dieselben Inhalte ab (72, 122). */
  function forget(gone: string) {
    if (!id.value) return
    latest = undefined
    if (id.value === gone) {
      id.value = undefined
      items.value = []
      problem.value = null
      return
    }
    // Bei anderer Quelle entscheidet der Bestand, welche redigierten Fassungen eigenständig bleiben.
    items.value = items.value.filter((doc) => !doc.origin?.sources.some((source) => source.contextId === gone))
    void load(id.value)
  }

  /** Neue Fassungen, Rechte, Freigaben und Zustände ändern Zustand und Sperre: neu lesen. */
  const reload = (changed: string) => void (changed === id.value && load(changed))
  const follow = followOnce(() => onContextChanges(reload))

  return { items, problem, busy, load, overview, redact, release, discard, forget, follow }
})
