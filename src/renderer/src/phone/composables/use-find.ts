/** Sucht, während jemand tippt (remote-control/246): immer nur die neueste Eingabe, und weiter, solange noch Dateien dazukommen. */
import { onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue'
import type { FindScope, RemoteFound } from '../../../../shared/remote/mentions'
import { findMentions } from '../api/mentions'
import { useConnection } from './use-connection'

/** So lange ruht das Tippen, bis die Eingabe zum Rechner geht. */
const TYPING_MS = 100
/** Pause, bis die Suche nach weiteren Dateien fragt. */
const PENDING_MS = 600

export function useFind(scope: FindScope, query: Readonly<Ref<string>>) {
  const { send } = useConnection()
  const found = shallowRef<RemoteFound>()
  /** Zu dieser Eingabe gehören die Treffer. */
  const asked = ref('')
  const failed = ref(false)
  let left: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  async function ask(): Promise<void> {
    stop()
    const own = (left = new AbortController())
    const text = query.value
    const read = await findMentions(send, scope, text, own.signal)
    if (own.signal.aborted) return
    failed.value = 'reason' in read
    if ('reason' in read) return
    found.value = read
    asked.value = text
    if (read.pending) timer = setTimeout(() => void ask(), PENDING_MS)
  }
  function stop(): void {
    clearTimeout(timer)
    left?.abort()
  }
  watch(query, () => {
    stop()
    timer = setTimeout(() => void ask(), TYPING_MS)
  })
  void ask()
  onScopeDispose(stop)
  return { found, asked, failed, ask }
}
