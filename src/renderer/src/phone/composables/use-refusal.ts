/** Warum die letzte Eingabe in einem Chat nicht ankam, als Satz. */
import { computed, type Ref } from 'vue'
import type { Delivery } from '../api/sessions'
import { useRemoteText } from './use-remote-text'

export function useRefusal(refused: Readonly<Ref<Exclude<Delivery, 'done'> | undefined>>) {
  const t = useRemoteText()
  return computed(() => {
    // Dass die Verbindung fehlt oder der Rechner etwas nicht anbietet, sagt schon der Rahmen.
    if (!refused.value || refused.value === 'offline' || refused.value === 'not-served') return undefined
    return { ...t.value.inputRefused, unconfirmed: t.value.refused }[refused.value]
  })
}
