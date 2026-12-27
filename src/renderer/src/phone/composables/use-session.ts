/** Eine geöffnete Session: ihr Stand, und was dieses Handy an sie schickt. Lebt so lange wie ihre Ansicht. */
import { computed, onScopeDispose, ref, shallowRef } from 'vue'
import type { RemoteAction, RemoteRequest, RemoteView } from '../../../../shared/remote'
import type { LinkRef } from '../../../../shared/sessions/chat-links'
import { mentionKey, type RemoteMentionRef } from '../../../../shared/remote/mentions'
import {
  nothingAttached,
  readSession,
  sendAction,
  sendPrompt,
  type Attached,
  type Delivery,
  type Message
} from '../api/sessions'
import { useConnection } from './use-connection'
import { useHistory } from './use-history'
import { useLive } from './use-live'
import { useNotifications } from './use-notifications'
import { useOpenProjects } from './use-projects'
import { useSeen } from './use-seen'

/** So lange nach einem „gibt es nicht“ fragt das Handy noch einmal: Der Rechner startet vielleicht gerade neu. */
export const SURE_MS = 2_000

export type TerminalKey = Extract<RemoteAction, { decision: 'key' }>['key']

/** `following`: Der Leser steht am Ende des Verlaufs. */
export function useSession(id: string, gone: () => void, following: () => boolean) {
  const { send } = useConnection()
  const { report } = useNotifications()
  const { last, keep, open, leaveOpen } = useSeen(id)
  /** Anfangs, was hier zuletzt stand; bis der Rechner antwortet, lässt sich darauf nichts tun (`fresh`). */
  const view = shallowRef<RemoteView | undefined>(last?.view)
  const fresh = ref(false)
  /** Der Rechner antwortete, aber nicht mit einem Stand. */
  const failed = ref(false)
  const { history, loading, receive, loadEarlier } = useHistory(id, following, last?.history)
  /** Ein Auftrag ist unterwegs; bis der neue Stand da ist, geht kein zweiter. */
  const busy = ref(false)
  /** Warum der letzte Auftrag nicht sicher ankam. */
  const refused = ref<Exclude<Delivery, 'done'>>()
  /** Hier wurde gerade eine Anfrage beantwortet; mit der nächsten Nachricht ist das vorbei. */
  const decided = ref(false)
  /** Die eigene Nachricht: Sie steht sofort im Verlauf, bis der Rechner sie dort oder als wartend zeigt. */
  const underway = shallowRef<Message>()
  /** Das Senden läuft noch; so lange ist das Eingabefeld leer. */
  const handing = ref(false)
  /** Der Rechner hat sie angenommen; sein nächster Stand gilt. */
  let handed = false
  const recorded = (request: string): boolean => !!history.value?.arrived?.includes(request)
  const arrived = (request: string): boolean =>
    recorded(request) || !!view.value?.waiting?.messages.some(({ id: of }) => of === request)
  const sending = computed(() => (underway.value && !arrived(underway.value.request) ? underway.value : undefined))
  /**
   * Sie steht im Verlauf, aber die Antwort auf das Senden und damit der Beginn ihres Auftrags fehlt noch
   * (remote-control/217). Nimmt der Rechner sie nicht an, ist auch das vorbei.
   */
  const awaited = computed(() => !!underway.value && recorded(underway.value.request))
  /** Er liegt im Archiv; dass es ihn hier dann nicht mehr gibt, ist kein Verlust. */
  let archived = false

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
    const settles = handed
    const read = await readSession(send, id)
    failed.value = 'reason' in read && read.reason === 'failed'
    if ('reason' in read) {
      if (read.reason === 'gone' && !archived) missing()
      return
    }
    found()
    if (read.history) await receive(read.history)
    view.value = read
    if (settles) underway.value = undefined
    fresh.value = true
    keep({ view: read, history: history.value })
    report([id], read.status === 'needs-you' ? [id] : [])
  })

  // Geht sein Projekt gerade auf, ist er danach ohne Zutun bedienbar.
  useOpenProjects()?.follow(refresh)

  /** Auch das Ältere steht beim Wiederkommen noch da, sonst passte die Leseposition nicht mehr. */
  async function earlier(): Promise<void> {
    await loadEarlier()
    if (view.value) keep({ view: view.value, history: history.value })
  }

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

  const parts = ({ images, files, mentions }: Attached) => [...images, ...files, ...mentions.map(mentionKey)]
  /** Unverändert noch einmal geschickt, kommt eine nicht doppelt an, solange offen ist, ob sie ankam. */
  function messageOf(text: string, attached: Attached): Message {
    const now = parts(attached)
    const earlier = open()
    const before = earlier && parts(earlier)
    const same = before?.length === now.length && before.every((item, index) => item === now[index])
    if (earlier?.text === text && same) return earlier
    return { request: crypto.randomUUID(), text, ...attached }
  }

  type Lost = (missing: readonly RemoteMentionRef[]) => void
  async function hand(message: Message, lost?: Lost): Promise<boolean> {
    decided.value = false
    handed = false
    underway.value = message
    const sent = await deliver(async (target) => {
      const result = await sendPrompt(send, target, message, lost)
      handed = result === 'done'
      return result
    })
    if (!sent) underway.value = undefined
    return sent
  }
  /** Was davon noch einmal mit derselben Kennung gehen muss. */
  const unconfirmed = (sent: boolean, message: Message): Message | undefined =>
    !sent && refused.value === 'unconfirmed' ? message : undefined

  /** `lost` erfährt, welche angehängten Einträge es nicht mehr gibt. */
  async function prompt(text: string, attached = nothingAttached, lost?: Lost): Promise<boolean> {
    if (busy.value) return false
    const message = messageOf(text, attached)
    handing.value = true
    // Schon jetzt: Wer den Chat öffnet, während sie unterwegs ist, schickt dieselbe.
    leaveOpen(message)
    const sent = await hand(message, lost)
    leaveOpen(unconfirmed(sent, message))
    // Erst nach dem Aufrufer, der Text und Anhänge wegräumt: Sonst ständen sie für einen Augenblick wieder da (278).
    setTimeout(() => (handing.value = false))
    return sent
  }

  let judged: Message | undefined
  /** Beantwortet die letzte Antwort mit einem Tipper; was im Eingabefeld steht, bleibt davon unberührt. */
  async function judge(text: string): Promise<void> {
    if (busy.value) return
    // Steht die offene schon im Verlauf, gilt der Tipper einer neueren Antwort.
    const again = judged?.text === text && !arrived(judged.request) ? judged : undefined
    const message = again ?? { request: crypto.randomUUID(), text, ...nothingAttached }
    judged = unconfirmed(await hand(message), message)
  }

  async function answer(order: (target: { id: string; sequence: number }) => Promise<Delivery>): Promise<boolean> {
    return deliver(async (target) => {
      const result = await order(target)
      // Vor dem neuen Stand: Fehlt die Anfrage darin schon, bleibt sie trotzdem kurz stehen (`useAsked`).
      decided.value ||= result === 'done'
      return result
    })
  }

  const binding = ({ runId, requestId, actionId }: RemoteRequest) => ({ runId, requestId, actionId })
  /** Legt den Chat mit seinen Zweigen ins Archiv; `true`, sobald es geschah. */
  async function archive(): Promise<boolean> {
    if (busy.value || !view.value) return false
    busy.value = true
    refused.value = undefined
    const result = await sendAction(send, { id, sequence: view.value.sequence, decision: 'archive' })
    archived = result === 'done'
    if (result !== 'done') refused.value = result
    busy.value = false
    return archived
  }

  return {
    view,
    fresh,
    failed,
    refresh,
    archive,
    history,
    loading,
    loadEarlier: earlier,
    busy,
    refused,
    sending,
    awaited,
    handing,
    decided,
    prompt,
    judge,
    decide: (request: RemoteRequest, decision: 'approve' | 'approve-session' | 'deny') =>
      answer((target) => sendAction(send, { ...target, ...binding(request), decision })),
    reply: (request: RemoteRequest, text: string) =>
      answer((target) => sendAction(send, { ...target, ...binding(request), decision: 'reply', text })),
    allowAll: (on: boolean) => answer((target) => sendAction(send, { ...target, decision: 'allow-all', on })),
    wake: (on: { file: string; text: string } | undefined) =>
      deliver((target) => sendAction(send, { ...target, decision: 'wake', ...(on && { on }) })),
    daily: (on: { time: string; text: string } | undefined) =>
      deliver((target) => sendAction(send, { ...target, decision: 'daily', ...(on && { on }) })),
    events: (change: 'allow' | 'forbid' | 'end', subscription?: string) =>
      deliver((target) =>
        sendAction(send, { ...target, decision: 'events', change, ...(subscription && { subscription }) })
      ),
    unlink: ({ kind, id }: LinkRef) =>
      deliver((target) => sendAction(send, { ...target, decision: 'unlink', link: { kind, id } })),
    rename: (name: string) => deliver((target) => sendAction(send, { ...target, decision: 'rename', name })),
    withdraw: (message: string) => deliver((target) => sendAction(send, { ...target, decision: 'withdraw', message })),
    goOn: () => deliver((target) => sendAction(send, { ...target, decision: 'go-on' })),
    interrupt: (runId: string) => deliver((target) => sendAction(send, { ...target, decision: 'interrupt', runId })),
    press: (key: TerminalKey, sequence: number) =>
      deliver((target) => sendAction(send, { ...target, decision: 'key', key }), sequence),
    type: (text: string) => deliver((target) => sendAction(send, { ...target, decision: 'type', text }))
  }
}
