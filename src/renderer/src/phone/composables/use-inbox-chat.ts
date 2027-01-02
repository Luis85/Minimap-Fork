/** Eine geöffnete Unterhaltung der Inbox und was sich in ihr tun lässt. Lebt so lange wie ihre Ansicht; ihr Inhalt steht beim Wiederkommen sofort da. */
import { computed, onScopeDispose, ref } from 'vue'
import type { InboxMove } from '../../../../shared/inbox-view'
import type { RemoteInboxChat } from '../../../../shared/remote/inbox'
import type { InboxProblem } from '../api/inbox'
import { readChatWithPhotos } from './use-contact-avatars'
import { useConnection } from './use-connection'
import { useInboxOrder } from './use-inbox-order'
import { useRecent } from './use-recent'
import { useRepeat } from './use-repeat'
import { useSureGone } from './use-sure-gone'

/** Solange ein Agent daran arbeitet, kommt bald etwas Neues. */
const BUSY_MS = 5_000
const QUIET_MS = 15_000

/** `changed` folgt auf alles, was die Liste betrifft. */
export function useInboxChat(id: string, on: { gone(): void; changed(): void }) {
  const { send, paired } = useConnection()
  const { act, acting: sending } = useInboxOrder()
  const syncing = ref(false)
  const acting = computed(() => sending.value || syncing.value)
  const { value: chat, fresh, take, forget } = useRecent<RemoteInboxChat>('inbox', id)
  /** Der letzte Versuch brachte nichts; Gelesenes bleibt stehen. */
  const failed = ref(false)
  const problem = ref<InboxProblem>()
  const left = new AbortController()

  async function load(): Promise<void> {
    const read = await readChatWithPhotos(send, id, left.signal)
    if (left.signal.aborted) return
    const reason = 'reason' in read ? read.reason : undefined
    failed.value = !!reason && reason !== 'gone'
    if (reason === 'gone') return missing()
    if ('reason' in read) return
    found()
    take(read)
  }
  const refresh = useRepeat(
    () => paired.value && !left.signal.aborted,
    () => (chat.value?.orders.length || chat.value?.row.running ? BUSY_MS : QUIET_MS),
    load
  )
  async function retry() {
    failed.value = false
    await refresh()
  }
  const { missing, found } = useSureGone(() => {
    forget()
    on.gone()
  }, refresh)
  /** Ob es gelang. Danach steht der neue Stand da, auch wenn es nicht ging. */
  async function move(next: InboxMove): Promise<boolean> {
    if (acting.value) return false
    problem.value = undefined
    const { reason } = await act(next)
    problem.value = reason
    if (left.signal.aborted) return !reason
    syncing.value = true
    try {
      await refresh()
      on.changed()
    } finally {
      syncing.value = false
    }
    return !reason
  }
  onScopeDispose(() => left.abort())
  return { chat, fresh, failed, problem, acting, retry, move }
}
