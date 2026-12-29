/** Eine geöffnete Session: ihr Stand, und was dieses Handy an sie schickt. Lebt so lange wie ihre Ansicht. */
import { onScopeDispose, ref, shallowRef } from 'vue'
import type { RemoteAction, RemoteRequest, RemoteView } from '../../../../shared/remote'
import { readSession, sendAction, type Delivery } from '../api/sessions'
import { useConnection } from './use-connection'
import { useHistory } from './use-history'
import type { useOrders } from './use-orders'
import { useLive } from './use-live'
import { useNotifications } from './use-notifications'

/** So lange nach einem „gibt es nicht“ fragt das Handy noch einmal: Der Rechner startet vielleicht gerade neu. */
export const SURE_MS = 2_000

export type TerminalKey = Extract<RemoteAction, { decision: 'key' }>['key']

/** `following`: Der Leser steht am Ende des Verlaufs. */
export function useSession(
  id: string,
  gone: () => void,
  following: () => boolean,
  orders: ReturnType<typeof useOrders>
) {
  const { send } = useConnection()
  const { report } = useNotifications()
  const view = shallowRef<RemoteView>()
  const { history, loading, receive, loadEarlier } = useHistory(id, following)
  /** Ein Auftrag ist unterwegs; bis der neue Stand da ist, geht kein zweiter. */
  const busy = ref(false)
  /** Warum der letzte Auftrag nicht sicher ankam. */
  const refused = ref<Exclude<Delivery, 'done'>>()

  let asking: ReturnType<typeof setTimeout> | undefined
  /** Schon einmal gab es ihn nicht, und seitdem verging `SURE_MS`. */
  let sure = false
  function missing(): void {
    if (sure) return gone()
    asking ??= setTimeout(() => {
      sure = true
      void refresh()
    }, SURE_MS)
  }
  function found(): void {
    clearTimeout(asking)
    asking = undefined
    sure = false
  }
  onScopeDispose(() => clearTimeout(asking))

  const { refresh } = useLive(id, async () => {
    const read = await readSession(send, id)
    if ('reason' in read) {
      if (read.reason === 'gone') missing()
      return
    }
    found()
    if (read.history) await receive(read.history)
    view.value = read
    report([id], read.status === 'needs-you' ? [id] : [])
  })

  /** `shown`: der Stand, auf den sich der Auftrag bezieht, wenn er schon vor dem Absenden feststand. */
  async function deliver(
    order: (target: { id: string; sequence: number }) => Promise<Delivery>,
    shown = view.value?.sequence
  ): Promise<boolean> {
    if (busy.value || shown === undefined) return false
    busy.value = true
    refused.value = undefined
    const result = await order({ id, sequence: shown })
    if (result !== 'done') refused.value = result
    await refresh()
    busy.value = false
    return result === 'done'
  }

  const binding = ({ runId, requestId, actionId }: RemoteRequest) => ({ runId, requestId, actionId })
  return {
    view,
    history,
    loading,
    loadEarlier,
    busy,
    refused,
    async prompt(text: string) {
      if (busy.value || !view.value || orders.pending(id)) return false
      refused.value = undefined
      const result = await orders.submit({ id, sequence: view.value.sequence }, text)
      // Verfall und eine fehlende Quittung stehen auch nach dem Wechsel zur Liste auf der Seite.
      if (result !== 'done' && result !== 'expired' && result !== 'unconfirmed') refused.value = result
      await refresh()
      return result === 'done'
    },
    decide: (request: RemoteRequest, decision: 'approve' | 'deny') =>
      deliver((target) => sendAction(send, { ...target, ...binding(request), decision })),
    reply: (request: RemoteRequest, text: string) =>
      deliver((target) => sendAction(send, { ...target, ...binding(request), decision: 'reply', text })),
    interrupt: (runId: string) => deliver((target) => sendAction(send, { ...target, decision: 'interrupt', runId })),
    press: (key: TerminalKey, sequence: number) =>
      deliver((target) => sendAction(send, { ...target, decision: 'key', key }), sequence),
    type: (text: string) => deliver((target) => sendAction(send, { ...target, decision: 'type', text }))
  }
}
