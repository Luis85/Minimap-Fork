import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { UserTemplateScope } from '../../../shared/interactions/templates'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'

type Listing = Awaited<ReturnType<typeof api.interactionLibrary.list>>

/**
 * Die eigenen Vorlagen dieser Umgebung (agent-driven-interactions/23; Q41, Q48): persönliche, Projekt- und
 * Teamvorlagen, geprüft im Hauptprozess, dazu abgewiesene Teamdateien. Neu gelesen bei `interaction-library.changed`;
 * Speichern und Entfernen gehen über diesen Store, Lesen der Vorschau darf die Oberfläche selbst.
 */
export const useInteractionLibraryStore = defineStore('interaction-library', () => {
  const templates = shallowRef<Listing['templates']>([])
  const rejected = shallowRef<Listing['rejected']>([])
  /** Ob gerade gespeichert oder entfernt wird. */
  const saving = ref(false)

  async function load(): Promise<void> {
    try {
      const listing = await api.interactionLibrary.list()
      templates.value = listing.templates
      rejected.value = listing.rejected
    } catch (error) {
      reportError('Eigene Vorlagen lesen', error)
    }
  }

  /** Folgt den Vorlagen der Umgebung, solange die Erweiterung läuft (`followers`). */
  const follow = followOnce(() => {
    const stop = api.interactionLibrary.onChanged(() => void load())
    void load()
    return [stop]
  })

  /** Speichert die bereinigte Vorlage der gezeigten Fassung; der Grund, wenn nicht. */
  async function save(input: {
    interactionId: string
    version: number
    origin: UserTemplateScope
    name: string
  }): Promise<{ id: string; version: number } | { reason: string }> {
    if (saving.value) return { reason: 'conflict' }
    saving.value = true
    try {
      const saved = await api.interactionLibrary.save(input)
      if (!('reason' in saved)) await load()
      return saved
    } catch (error) {
      reportError('Vorlage speichern', error)
      return { reason: 'unavailable' }
    } finally {
      saving.value = false
    }
  }

  async function remove(id: string): Promise<boolean> {
    if (saving.value) return false
    saving.value = true
    try {
      const removed = await api.interactionLibrary.remove({ id })
      if ('reason' in removed) return false
      await load()
      return true
    } catch (error) {
      reportError('Vorlage entfernen', error)
      return false
    } finally {
      saving.value = false
    }
  }

  return { templates, rejected, saving, follow, save, remove, load }
})
