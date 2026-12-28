/**
 * Eine Session, die nur aus der Übersicht heraus angesehen oder umbenannt wird (remote-control/285). Sie gilt damit nicht
 * als geöffnet: Weder ihr Verlauf noch ihre Meldungen ändern sich, anders als bei `useSession`.
 */
import { computed, ref, shallowRef } from 'vue'
import type { RemoteAction, RemoteView } from '../../../../shared/remote'
import type { LinkRef } from '../../../../shared/sessions/chat-links'
import { readSession, sendAction, type Delivery } from '../api/sessions'
import { useConnection } from './use-connection'
import { useLive } from './use-live'
import { useRefusal } from './use-refusal'
import { useSureGone } from './use-sure-gone'

type Change = Extract<RemoteAction, { decision: 'rename' | 'unlink' }>
type Own<Of> = Of extends unknown ? Omit<Of, 'id' | 'sequence'> : never

export function useRowSession(id: string, gone: () => void) {
  const { send, online } = useConnection()
  const view = shallowRef<RemoteView>()
  const failed = ref(false)
  const busy = ref(false)
  const refused = ref<Exclude<Delivery, 'done'>>()
  const { missing, found } = useSureGone(gone, () => refresh())
  const { refresh } = useLive(id, async () => {
    const read = await readSession(send, id)
    failed.value = 'reason' in read && read.reason === 'failed'
    if (!('reason' in read)) {
      found()
      view.value = read
    } else if (read.reason === 'gone') missing()
  })
  /** `true`, sobald der Rechner es angenommen hat; sonst steht der Grund in `problem`. */
  async function change(order: Own<Change>): Promise<boolean> {
    if (busy.value || !view.value) return false
    busy.value = true
    refused.value = undefined
    const result = await sendAction(send, { ...order, id, sequence: view.value.sequence })
    if (result !== 'done') refused.value = result
    await refresh()
    busy.value = false
    return result === 'done'
  }
  return {
    ...{ view, failed, refresh },
    locked: computed(() => busy.value || !view.value || !online.value),
    problem: useRefusal(refused),
    rename: (name: string) => change({ decision: 'rename', name }),
    unlink: ({ kind, id: to }: LinkRef) => change({ decision: 'unlink', link: { kind, id: to } })
  }
}
