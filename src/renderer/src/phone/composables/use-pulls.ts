/**
 * Die Pull Requests der offenen Projekte, solange `wanted` gilt. Der Rechner liest dafür nur seinen Stand; sein Strom
 * meldet Änderungen an Sessions, nicht an Pull Requests, darum sieht die Liste hier selbst nach.
 */
import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { RemotePullList } from '../../../../shared/remote-pulls'
import { useDomEvent } from '../../composables/use-dom-event'
import { listPulls } from '../api/pulls'
import { useConnection } from './use-connection'

const REFRESH_MS = 60_000

export function usePulls(wanted: () => boolean) {
  const { send, paired, online } = useConnection()
  /** `undefined`, bis die erste Liste da ist. */
  const list = shallowRef<RemotePullList>()
  /** Der letzte Versuch schlug fehl; eine ältere Liste bleibt stehen. */
  const failed = ref(false)
  let disposed = false
  let next: ReturnType<typeof setTimeout> | undefined
  let running: Promise<void> | undefined
  const active = (): boolean => !disposed && paired.value && wanted()

  async function load(): Promise<void> {
    const read = await listPulls(send)
    running = undefined
    if (!active()) return
    failed.value = 'reason' in read
    if (!('reason' in read)) list.value = read
    next = setTimeout(() => void refresh(), REFRESH_MS)
  }
  function refresh(): Promise<void> {
    clearTimeout(next)
    return (running ??= load())
  }

  watch(
    active,
    (on) => {
      if (on) void refresh()
      else clearTimeout(next)
    },
    { immediate: true }
  )
  watch(online, (back) => {
    if (back && active()) void refresh()
  })
  useDomEvent('document', 'visibilitychange', () => {
    if (!document.hidden && active()) void refresh()
  })
  onScopeDispose(() => {
    disposed = true
    clearTimeout(next)
  })
  return { list, failed, refresh }
}
