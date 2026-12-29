/** Die offenen Bitten um eine Freigabe, solange dieses Gerät sie erteilen darf. Der Strom meldet sie nicht; die Liste sieht selbst nach. */
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import type { RemoteGrant } from '../../../../shared/remote/grants'
import { listGrants } from '../api/grants'
import { oneAtATime } from '../one-at-a-time'
import { useConnection } from './use-connection'
import { useReturn } from './use-return'

const REFRESH_MS = 20_000

/** `opened`: die geöffnete Bitte; `current` ist ihr heutiger Stand oder nichts, wenn sie nicht mehr offen ist. */
export function useGrants(opened: () => RemoteGrant | undefined) {
  const { send, paired, device } = useConnection()
  const items = shallowRef<readonly RemoteGrant[]>([])
  let disposed = false
  let next: ReturnType<typeof setTimeout> | undefined
  const active = (): boolean => !disposed && paired.value && device.value.control

  const loadLatest = oneAtATime(async () => {
    const read = await listGrants(send)
    if (active() && !('reason' in read)) items.value = read
  }, active)
  async function refresh(): Promise<void> {
    clearTimeout(next)
    await loadLatest()
    clearTimeout(next)
    if (active()) next = setTimeout(() => void refresh(), REFRESH_MS)
  }
  watch(
    active,
    (on) => {
      if (on) return void refresh()
      clearTimeout(next)
      items.value = []
    },
    { immediate: true }
  )
  useReturn(() => {
    if (active()) void refresh()
  })
  onScopeDispose(() => {
    disposed = true
    clearTimeout(next)
  })
  const current = computed(() => items.value.find(({ request }) => request.id === opened()?.request.id))
  return { items, current, refresh }
}
