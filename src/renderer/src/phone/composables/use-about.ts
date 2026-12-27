/**
 * Die Angaben zu einem Chat, solange ihr Blatt offen ist (remote-control/221): erst, was der Rechner schon weiß, dann mit
 * neu gelesenem Kontingent. Endet ein Auftrag, liest es noch einmal.
 */
import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { RemoteAbout } from '../../../../shared/remote/about'
import { readAbout } from '../api/about'
import { useConnection } from './use-connection'

export function useAbout(id: string, status: () => string) {
  const { send } = useConnection()
  const about = shallowRef<RemoteAbout>()
  const loading = ref(false)
  /** Der letzte Versuch brachte nichts; Gelesenes bleibt stehen. */
  const failed = ref(false)
  const left = new AbortController()

  async function load(): Promise<void> {
    if (loading.value) return
    loading.value = true
    for (const atOnce of [true, false]) {
      const read = await readAbout(send, id, atOnce, left.signal)
      if (left.signal.aborted) return
      failed.value = 'reason' in read
      if (!('reason' in read)) about.value = read
    }
    loading.value = false
  }
  /** Nach einer Änderung am Chat; auf das Kontingent wartet es nicht. */
  async function refresh(): Promise<void> {
    const read = await readAbout(send, id, true, left.signal)
    if (!left.signal.aborted && !('reason' in read)) about.value = read
  }
  void load()
  watch(status, () => void load())
  onScopeDispose(() => left.abort())
  return { about, loading, failed, refresh }
}
