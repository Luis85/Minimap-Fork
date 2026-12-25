/** Eine geöffnete Session: ihr Stand, und was dieses Handy an sie schickt. Lebt so lange wie ihre Ansicht. */
import { ref, shallowRef } from 'vue'
import type { RemoteAction, RemoteRequest, RemoteView } from '../../../../shared/remote'
import { readSession, sendAction, sendPrompt, type Delivery } from '../api/sessions'
import { useConnection } from './use-connection'
import { useHistory } from './use-history'
import { useLive } from './use-live'
import { useNotifications } from './use-notifications'

export type TerminalKey = Extract<RemoteAction, { decision: 'key' }>['key']

/** `following`: Der Leser steht am Ende des Verlaufs. */
export function useSession(id: string, gone: () => void, following: () => boolean) {
  const { send } = useConnection()
  const { report } = useNotifications()
  const view = shallowRef<RemoteView>()
  const { history, loading, receive, loadEarlier } = useHistory(id, following)
  /** Ein Auftrag ist unterwegs; bis der neue Stand da ist, geht kein zweiter. */
  const busy = ref(false)
  /** Warum der letzte Auftrag nicht sicher ankam. */
  const refused = ref<Exclude<Delivery, 'done'>>()
  /** Hier wurde gerade eine Anfrage beantwortet; mit der nächsten Nachricht ist das vorbei. */
  const decided = ref(false)
  /** Der Auftrag, der gerade unterwegs ist: Er steht sofort im Verlauf. */
  const sending = ref<string>()
  /** So viele Bilder gehen mit ihm. */
  const carried = ref(0)

  const { refresh } = useLive(id, async () => {
    const read = await readSession(send, id)
    if ('reason' in read) {
      if (read.reason === 'gone') gone()
      return
    }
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

  async function prompt(text: string, images: readonly string[] = []): Promise<boolean> {
    if (busy.value) return false
    decided.value = false
    sending.value = text
    carried.value = images.length
    const sent = await deliver((target) => sendPrompt(send, target, text, images))
    sending.value = undefined
    return sent
  }

  async function answer(order: (target: { id: string; sequence: number }) => Promise<Delivery>): Promise<boolean> {
    const done = await deliver(order)
    decided.value ||= done
    return done
  }

  const binding = ({ runId, requestId, actionId }: RemoteRequest) => ({ runId, requestId, actionId })
  return {
    view,
    history,
    loading,
    loadEarlier,
    busy,
    refused,
    sending,
    carried,
    decided,
    prompt,
    decide: (request: RemoteRequest, decision: 'approve' | 'approve-session' | 'deny') =>
      answer((target) => sendAction(send, { ...target, ...binding(request), decision })),
    reply: (request: RemoteRequest, text: string) =>
      answer((target) => sendAction(send, { ...target, ...binding(request), decision: 'reply', text })),
    allowAll: (on: boolean) => answer((target) => sendAction(send, { ...target, decision: 'allow-all', on })),
    interrupt: (runId: string) => deliver((target) => sendAction(send, { ...target, decision: 'interrupt', runId })),
    press: (key: TerminalKey, sequence: number) =>
      deliver((target) => sendAction(send, { ...target, decision: 'key', key }), sequence),
    type: (text: string) => deliver((target) => sendAction(send, { ...target, decision: 'type', text }))
  }
}
