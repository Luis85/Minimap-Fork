/** Warum die letzte Eingabe in einem Chat nicht ankam, als Satz. */
import { computed, type Ref } from 'vue'
import { MAX_NATIVE_REFERENCES } from '../../../../shared/sessions/native-context'
import type { Delivery } from '../api/sessions'
import { useRemoteText } from './use-remote-text'

export function useRefusal(refused: Readonly<Ref<Exclude<Delivery, 'done'> | undefined>>) {
  const t = useRemoteText()
  return computed(() => {
    // Dass die Verbindung fehlt, sagt schon der Rahmen.
    if (!refused.value || refused.value === 'offline') return undefined
    if (typeof refused.value === 'object')
      return t.value.tooManyReferences(refused.value.referenceCount, MAX_NATIVE_REFERENCES)
    return { ...t.value.inputRefused, unconfirmed: t.value.refused }[refused.value]
  })
}
