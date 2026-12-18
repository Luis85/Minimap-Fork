import { watch } from 'vue'
import { disables } from '../settings/provider-disable'
import { useProviderSettingsStore } from '../stores/provider-settings'
import type { ProviderDraft } from './use-provider-draft'
import { useSaveSoon, type SaveSoon } from './use-save-soon'

/**
 * Sofort speichern für den Entwurf der Anbieter (app-rahmen/86, Entscheidung 4): Eine Änderung schreibt nach der
 * Frist der Seite, beim Aushängen sofort. Ein neu geladener Entwurf ist keine Änderung (`changed` vergleicht mit dem
 * gespeicherten Stand). Solange die Rückfrage zum Abschalten offen ist, schreibt nichts; nimmt die Änderung das
 * Abschalten zurück, schließt die Rückfrage und es wird wieder gespeichert.
 */
export function useProviderAutosave(entry: ProviderDraft): SaveSoon {
  const store = useProviderSettingsStore()
  const saver = useSaveSoon(() => {
    if (!entry.confirming.value) void entry.save()
  })
  watch(entry.content, () => {
    const draft = entry.draft.value
    if (!draft || !entry.changed.value) return
    if (entry.confirming.value && !disables(draft, store.current)) entry.confirming.value = false
    if (!entry.confirming.value) saver.soon()
  })
  return saver
}
