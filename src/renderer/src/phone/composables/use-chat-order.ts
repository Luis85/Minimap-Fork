import { computed, ref, type WritableComputedRef } from 'vue'
import { storedOrder, storeOrder } from '../defaults-store'
import type { ChatOrder } from '../sessions/session-groups'

/** Wonach die Übersicht der Chats gruppiert und sortiert; die Wahl bleibt auf diesem Gerät. */
export function useChatOrder(): WritableComputedRef<ChatOrder> {
  const kept = ref(storedOrder())
  return computed({
    get: () => kept.value,
    set(value) {
      kept.value = value
      storeOrder(value)
    }
  })
}
