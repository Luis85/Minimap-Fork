import { onScopeDispose, ref, watch } from 'vue'
import { api } from '../app/api'

/**
 * Der Gast einer Frage im App-Rahmen (agent-driven-interactions/04): öffnet ihn
 * zu jeder Fassung neu und schließt ihn mit dem Rahmen. `tabId` ist `undefined`,
 * solange er lädt, und `false`, wenn er nicht öffnen konnte oder an ein anderes
 * Fenster ging. Überholen sich zwei Aufrufe, zählt nur die Antwort des letzten.
 */
export function useInteractionGuest(interactionId: () => string, version: () => number) {
  const tabId = ref<string | false>()
  let latest = 0

  async function open(): Promise<void> {
    const call = ++latest
    tabId.value = undefined
    const opened = await api.interactions
      .open({ interactionId: interactionId() })
      .catch(() => ({ reason: 'unavailable' as const }))
    if (call === latest) tabId.value = 'reason' in opened ? false : opened.tabId
  }

  /** Der Gast gehört nicht mehr diesem Fenster; ein laufendes Öffnen zählt nicht mehr. */
  function lose(): void {
    latest++
    tabId.value = false
  }

  // Zwei Quellen statt eines neuen Arrays je Lauf: Sonst öffnete jede neue Auswahl den Gast neu.
  watch([interactionId, version], open, { immediate: true })
  onScopeDispose(() => api.interactions.close({ interactionId: interactionId() }))

  return { tabId, open, lose }
}
