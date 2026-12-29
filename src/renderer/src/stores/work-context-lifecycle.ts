import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { LifecycleAction } from '../../../shared/work-contexts/lifecycle'
import type { LinkView, NewLink } from '../../../shared/work-contexts/links'
import type { WorkContextSummary } from '../../../shared/work-contexts/model'
import type { RelinkChoices, RelinkTarget } from '../../../shared/work-contexts/relink'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { useWorkContextsStore } from './work-contexts'

/**
 * Lebenszyklus, Archiv, Verknüpfungen und Zuordnung des Ordners (M15, Ticket 57). Die reguläre
 * Liste und der geöffnete Stand liegen in `useWorkContextsStore`; das Archiv steht hier getrennt
 * und lädt erst, wenn es gezeigt wird. Gründe eines Fehlschlags stehen wie beim Editor in
 * `useWorkContextsStore().problem`.
 */
export const useWorkContextLifecycleStore = defineStore('work-context-lifecycle', () => {
  const contexts = useWorkContextsStore()
  const archived = ref<WorkContextSummary[]>([])
  /** Das Archiv ist geladen; erst dann folgt es Änderungen aus anderen Fenstern. */
  const archiveLoaded = ref(false)
  let archiveRequested = false
  const links = shallowRef<Record<string, LinkView[]>>({})
  const choices = ref<RelinkChoices | null>(null)
  /** Eine abgelehnte oder fehlende Antwort gilt als nicht gesichert. */
  const safe = async <T>(reply: Promise<T>): Promise<T | { reason: 'storage' }> =>
    (await reply.catch(() => undefined)) ?? { reason: 'storage' }

  /** Nur die inzwischen wiederhergestellten Zeilen fehlen einer noch ausstehenden Archivantwort (121). */
  let latestArchive: Set<string> | undefined

  const loadArchive = () =>
    contexts.withDeletions(async (deleted) => {
      archiveRequested = true
      const restored = new Set<string>()
      latestArchive = restored
      const reply = await safe(api.workContexts.archive())
      if (latestArchive !== restored) return undefined
      latestArchive = undefined
      const listed = contexts.settle(reply)?.filter(({ id }) => !deleted.has(id) && !restored.has(id))
      if (listed) {
        archived.value = listed
        archiveLoaded.value = true
        contexts.knowArchived(listed.map(({ id }) => id))
      }
      return listed
    })
  /** Ohne geladenes Archiv nur die Kennungen: Zurück und Vor erreichen archivierte Stände (P1-10). */
  const noteArchive = () =>
    contexts.withDeletions(async (deleted) => {
      const restored = new Set<string>()
      latestArchive = restored
      const reply = await safe(api.workContexts.archive())
      if (latestArchive !== restored) return
      latestArchive = undefined
      if ('value' in reply)
        contexts.knowArchived(reply.value.map(({ id }) => id).filter((id) => !deleted.has(id) && !restored.has(id)))
    })

  /** Nach einem Wechsel stehen Liste und Archiv richtig: Archivierte nur im Archiv. */
  async function setState(id: string, action: LifecycleAction) {
    const valid = contexts.stillPresent(id)
    const reply = await safe(api.workContexts.setState({ id, action }))
    if (!valid()) return false
    const changed = contexts.settle(reply)
    if (!changed) return false
    if (action === 'restore') latestArchive?.add(id)
    contexts.show(changed, 'lifecycle')
    if (changed.state === 'archived') {
      contexts.contexts = contexts.contexts.filter((item) => item.id !== id)
      if (archiveRequested) await loadArchive()
      else if (latestArchive) void noteArchive()
    } else if (action === 'restore' && archiveRequested && !archiveLoaded.value && !latestArchive) {
      await loadArchive()
    } else archived.value = archived.value.filter((item) => item.id !== id)
    return true
  }

  async function loadLinks(id: string) {
    // Lesen ohne Grund im Editor: Ohne Verknüpfungen bleibt der Stand voll nutzbar.
    const valid = contexts.stillPresent(id)
    const reply = await safe(api.workContexts.links({ id }))
    if (!valid()) return undefined
    if ('value' in reply) links.value = { ...links.value, [id]: reply.value }
    return 'value' in reply ? reply.value : undefined
  }
  /** Jede Änderung liest die Verknüpfungen und die Liste neu: Die Zahl steht in jeder Zeile. */
  async function afterLinks(id: string, ok: boolean) {
    if (ok) await Promise.all([loadLinks(id), contexts.load()])
    return ok
  }
  const link = async (id: string, input: NewLink) =>
    afterLinks(id, !!contexts.settle(await safe(api.workContexts.link({ id, link: input }))))
  const unlink = async (id: string, linkId: string) =>
    afterLinks(id, !!contexts.settle(await safe(api.workContexts.unlink({ id, linkId }))))
  const adopt = async (id: string, linkId: string) =>
    afterLinks(id, !!contexts.settle(await safe(api.workContexts.confirmLink({ id, linkId }))))

  async function loadChoices() {
    choices.value = contexts.settle(await safe(api.workContexts.relinkChoices())) ?? null
    return choices.value
  }
  /** Bindet den Ordner ausdrücklich; danach gilt die Liste des gewählten Projekts. */
  async function relink(target: RelinkTarget) {
    const done = !!contexts.settle(await safe(api.workContexts.relink({ target })))
    if (done) {
      choices.value = null
      await contexts.load()
    }
    return done
  }

  const follow = followOnce(() => [
    api.workContexts.onLifecycleChanged(({ id }) => {
      void contexts.load()
      void (archiveRequested ? loadArchive() : noteArchive())
      void contexts.refresh(id)
      if (links.value[id]) void loadLinks(id)
    }),
    api.workContexts.onRelinked(() => {
      void contexts.load()
      void (archiveRequested ? loadArchive() : noteArchive())
    })
  ])

  return {
    archived,
    archiveLoaded,
    links,
    choices,
    loadArchive,
    setState,
    loadLinks,
    link,
    unlink,
    adopt,
    loadChoices,
    relink,
    follow
  }
})
