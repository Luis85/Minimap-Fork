/**
 * Verfallene Nachrichten (remote-control/157): Sie warteten am Rechner, als die Freigabe endete oder die App neu startete.
 * Von selbst gehen sie nie mehr ab. Das Handy zeigt sie mit Grund, bis jemand sie noch einmal sendet oder zurücknimmt.
 *
 * Gemerkt wird jede wartende Nachricht schon beim Einreihen, nicht erst am Ende: So überlebt sie auch einen Absturz.
 */
import type { RemoteLapsed, RemoteReceipt, RemoteRow, RemoteView } from '../../shared/remote'
import type { RemoteAttached } from '../../shared/remote/images'
import type { Disposable } from '../ports/disposable'
import type { HeldMessage, HeldMessages } from '../ports/held-messages'
import type { NativeItem } from './sources'

export type LapsedMessages = ReturnType<typeof lapsedMessages>

interface Parts {
  store: HeldMessages
  /** Ob dieses Gerät noch gekoppelt ist; die Nachricht eines anderen darf sonst jedes übernehmen. */
  isPaired(device: string): boolean
}

const sessionOf = (item: NativeItem): string => item.snapshot.sessionId
const hadFiles = ({ images, files }: HeldMessage): boolean => !!images || !!files?.length
/** Nach einem Neustart fehlen ihre Bilder und Dateien. */
const isBare = (message: HeldMessage): boolean => hadFiles(message) && !message.attached

function whyOf({ unclear, restarted }: HeldMessage): RemoteLapsed['why'] {
  if (unclear) return 'unclear'
  return restarted ? 'restart' : 'off'
}

export function lapsedMessages({ store, isPaired }: Parts) {
  const listeners = new Set<() => void>()
  const changed = (): void => listeners.forEach((listener) => listener())
  /** Diese warten in der laufenden Freigabe; für sie sorgt die Warteschlange. */
  const waiting = new Set<string>()
  /** Diese gehen gerade noch einmal hinaus: Ein zweites Gerät schickt sie nicht auch. */
  const claimed = new Set<string>()

  const without = (item: NativeItem, request: string): HeldMessage[] =>
    store.of(sessionOf(item)).filter((message) => message.request !== request)
  /** Die verfallenen; eine, deren Auftrag im Verlauf steht, kam doch an. */
  function lapsed(item: NativeItem): HeldMessage[] {
    const all = store.of(sessionOf(item))
    if (!all.length) return []
    const arrived = new Set(item.entry.conversation.history.map(({ commandId }) => commandId as string))
    const open = all.filter(({ id, request }) => waiting.has(request) || !arrived.has(id))
    if (open.length < all.length) store.save(sessionOf(item), open)
    return open.filter(({ request }) => !waiting.has(request))
  }
  const belongs = (message: HeldMessage, sender: string | undefined): boolean =>
    sender === undefined || message.sender === sender || message.sender === undefined || !isPaired(message.sender)
  const find = (item: NativeItem, request: string, sender: string | undefined): HeldMessage | undefined =>
    lapsed(item).find((message) => message.request === request && belongs(message, sender))
  function release(item: NativeItem, request: string): void {
    waiting.delete(request)
    store.save(sessionOf(item), without(item, request))
  }

  return {
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    /** Für die Warteschlange: Diese Nachricht wartet. */
    hold(item: NativeItem, message: HeldMessage): void {
      waiting.add(message.request)
      store.save(sessionOf(item), [...without(item, message.request), message])
    },
    /** Für die Warteschlange: Ihr Stand hat sich geändert. Eine, die inzwischen jemand zurücknahm, kommt nicht wieder. */
    update(item: NativeItem, message: HeldMessage): void {
      const all = store.of(sessionOf(item))
      const at = all.findIndex(({ request }) => request === message.request)
      if (at >= 0) store.save(sessionOf(item), all.with(at, message))
    },
    /** Für die Warteschlange: Sie ging ab oder wurde zurückgenommen. */
    release,
    has: (item: NativeItem): boolean => lapsed(item).length > 0,
    /**
     * Schickt eine verfallene noch einmal, mit den Anhängen von damals; jede andere geht unverändert durch. Genau einmal:
     * Solange sie hinausgeht, nimmt der Rechner sie kein zweites Mal an, danach ist sie keine verfallene mehr.
     */
    async resend(
      item: NativeItem,
      {
        request,
        attached,
        sender
      }: { request: string; attached: RemoteAttached | undefined; sender: string | undefined },
      send: (attached: RemoteAttached | undefined) => Promise<RemoteReceipt>
    ): Promise<RemoteReceipt> {
      if (claimed.has(request)) return { reason: 'changed' }
      const message = find(item, request, sender)
      if (!message) return send(attached)
      claimed.add(request)
      try {
        const result = await send(message.attached ? { ...message.attached, ...attached } : attached)
        if ('value' in result) {
          if (!waiting.has(request)) release(item, request)
          changed()
        }
        return result
      } finally {
        claimed.delete(request)
      }
    },
    withdraw(item: NativeItem, request: string, sender: string | undefined): RemoteReceipt {
      if (claimed.has(request) || !find(item, request, sender)) return { reason: 'changed' }
      release(item, request)
      changed()
      return { value: true }
    },
    /** Eine verfallene braucht den Nutzer, solange der Chat sonst nichts tut. */
    statusOf: (item: NativeItem, status: RemoteRow['status']): RemoteRow['status'] =>
      status === 'free' && lapsed(item).length ? 'needs-you' : status,
    countOf(item: NativeItem): Pick<RemoteRow, 'lapsed'> {
      const { length } = lapsed(item)
      return length ? { lapsed: length } : {}
    },
    viewOf(item: NativeItem): Pick<RemoteView, 'lapsed'> {
      const messages = lapsed(item).map((message) => ({
        id: message.request,
        text: message.text,
        ...(message.images && { images: message.images }),
        ...(message.files?.length && { files: message.files }),
        ...(message.mentions?.length && { mentions: message.mentions }),
        why: whyOf(message),
        ...(isBare(message) && { bare: true as const })
      }))
      return messages.length ? { lapsed: messages } : {}
    }
  }
}
