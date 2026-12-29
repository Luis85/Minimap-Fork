/** Die offenen Bitten um eine Freigabe, solange dieses Gerät sie erteilen darf (checks/11). Der Strom meldet sie nicht. */
import { computed, shallowRef, watch } from 'vue'
import type { RemoteGrant } from '../../../../shared/remote/grants'
import { listGrants } from '../api/grants'
import { useConnection } from './use-connection'
import { useRepeat } from './use-repeat'

const EVERY_MS = 20_000

/** `opened`: die geöffnete Bitte; `current` ist ihr heutiger Stand oder nichts, wenn sie nicht mehr offen ist. */
export function useGrants(opened: () => RemoteGrant | undefined) {
  const { send, paired, device } = useConnection()
  const items = shallowRef<readonly RemoteGrant[]>([])
  const active = (): boolean => paired.value && device.value.control
  const refresh = useRepeat(
    active,
    () => EVERY_MS,
    async () => {
      const read = await listGrants(send)
      if (active() && !('reason' in read)) items.value = read
    }
  )
  watch(active, (on) => {
    if (!on) items.value = []
  })
  const current = computed(() => items.value.find(({ request }) => request.id === opened()?.request.id))
  return { items, current, refresh }
}
