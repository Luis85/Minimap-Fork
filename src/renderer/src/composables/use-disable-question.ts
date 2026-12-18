import { computed } from 'vue'
import type { ProviderTarget } from '../../../shared/sessions/provider-offer'
import { newlyDisabled } from '../settings/provider-disable'
import { useProviderSettingsStore } from '../stores/provider-settings'
import type { ProviderDraft } from './use-provider-draft'
import type { SaveSoon } from './use-save-soon'

type InstanceId = ProviderTarget['instanceId']

/**
 * Die Rückfrage beim Abschalten einer Installation (app-rahmen/86, Entscheidung 4; Critique Runde 2, F8): Wer eine
 * Installation abhakt, wird sofort gefragt, ohne die Frist abzuwarten. Die Rückfrage steht unter der ersten neu
 * abgeschalteten Installation (`asking`); ohne eine solche (nur `direct`, oder `confirm-disable` vom Hauptprozess)
 * allgemein unter den Installationen. Bis zur Antwort sagt die Zeile „Wartet“. „Abbrechen“ lädt den gespeicherten
 * Stand, „Bestätigen“ schreibt mit `confirm`.
 */
export function useDisableQuestion(entry: ProviderDraft, saver: SaveSoon) {
  const store = useProviderSettingsStore()
  const waiting = computed(() => (entry.draft.value ? newlyDisabled(entry.draft.value, store.current) : []))
  const asking = computed<InstanceId | undefined>(() => (entry.confirming.value ? waiting.value[0] : undefined))

  function toggle(id: InstanceId): void {
    const ids = entry.draft.value?.disabled
    if (!ids) return
    if (ids.includes(id)) return void ids.splice(ids.indexOf(id), 1)
    ids.push(id)
    saver.cancel()
    void entry.save()
  }

  /** Ob die Zeile auf die Antwort wartet; sonst ist sie an oder abgeschaltet. */
  const isWaiting = (id: InstanceId): boolean => waiting.value.includes(id)

  function cancel(): void {
    saver.cancel()
    void entry.load()
  }

  function confirm(): void {
    void entry.save(true)
  }

  return { asking, toggle, isWaiting, cancel, confirm }
}

export type DisableQuestion = ReturnType<typeof useDisableQuestion>
