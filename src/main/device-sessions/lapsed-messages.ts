/**
 * Verfallene Nachrichten (remote-control/157): Sie warteten am Rechner, als die Freigabe endete oder die App neu startete.
 * Von selbst gehen sie nie mehr ab. Das Handy zeigt sie mit Grund, bis jemand sie noch einmal sendet oder zurücknimmt.
 *
 * Gemerkt wird jede wartende Nachricht schon beim Einreihen, nicht erst am Ende: So überlebt sie auch einen Absturz.
 */
import { randomUUID } from 'node:crypto'
import type { RemoteLapsed, RemoteReceipt, RemoteRow, RemoteView } from '../../shared/remote'
import type { RemoteAttached } from '../../shared/remote/images'
import type { Disposable } from '../ports/disposable'
import type { HeldMessage, HeldMessages } from '../ports/held-messages'
import type { NativeItem } from './sources'
import { hasBegun, turnOf } from './turns'

export type LapsedMessages = ReturnType<typeof lapsedMessages>

/** So viele erledigte je Chat merkt sich der Rechner; das Handy wiederholt nur seine letzte Bitte. */
const MOST_DONE = 10
const sessionOf = (item: NativeItem): string => item.snapshot.sessionId
const hadFiles = ({ images, files }: HeldMessage): boolean => !!images || !!files?.length
/** Nach einem Neustart fehlen ihre Bilder und Dateien. */
const isBare = (message: HeldMessage): boolean => hadFiles(message) && !message.attached

function whyOf({ unclear, restarted }: HeldMessage): RemoteLapsed['why'] {
  if (unclear) return 'unclear'
  return restarted ? 'restart' : 'off'
}

interface Resent {
  request: string
  attached: RemoteAttached | undefined
  sender: string | undefined
}

export function lapsedMessages(store: HeldMessages) {
  const listeners = new Set<() => void>()
  const changed = (): void => listeners.forEach((listener) => listener())

  const without = (item: NativeItem, request: string): HeldMessage[] =>
    store.of(sessionOf(item)).filter((message) => message.request !== request)
  /** Die verfallenen; eine, deren Auftrag begann, kam doch an. */
  function lapsed(item: NativeItem): HeldMessage[] {
    const all = store.of(sessionOf(item))
    if (!all.length) return []
    const open = all.filter((message) => message.done || message.active || !hasBegun(item, message.id))
    if (open.length < all.length) store.save(sessionOf(item), open)
    return open.filter(({ active, done }) => !active && !done)
  }
  /** Am Server gehört sie dem Gerät, das sie schickte; ohne `sender` fragt niemand danach. */
  const belongs = ({ device }: HeldMessage, sender: string | undefined): boolean =>
    sender === undefined || device === sender
  const find = (item: NativeItem, request: string, sender: string | undefined): HeldMessage | undefined =>
    lapsed(item).find((message) => message.request === request && belongs(message, sender))
  function release(item: NativeItem, request: string): void {
    store.save(sessionOf(item), without(item, request))
  }
  /** Ändert sie an ihrem Platz. Eine, die inzwischen jemand zurücknahm, kommt nicht wieder. */
  function replace(item: NativeItem, request: string, by: (message: HeldMessage) => HeldMessage): void {
    const all = store.of(sessionOf(item))
    if (all.some((message) => message.request === request))
      store.save(
        sessionOf(item),
        all.map((message) => (message.request === request ? by(message) : message))
      )
  }

  function forgetOldest(item: NativeItem): void {
    const all = store.of(sessionOf(item))
    const kept = new Set(all.filter(({ done }) => done).slice(-MOST_DONE))
    store.save(
      sessionOf(item),
      all.filter((message) => !message.done || kept.has(message))
    )
  }

  return {
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    /** Für die Warteschlange: Diese Nachricht wartet. */
    hold(item: NativeItem, message: HeldMessage): void {
      store.save(sessionOf(item), [...without(item, message.request), { ...message, active: 'waits' }])
    },
    /** Für die Warteschlange: Ihr Stand hat sich geändert; ob noch jemand für sie sorgt, bleibt. */
    update: (item: NativeItem, message: HeldMessage): void =>
      replace(item, message.request, ({ active }) => ({ ...message, active })),
    /** Für die Warteschlange: Ihre Freigabe endete, von jetzt an ist sie verfallen. */
    expire: (item: NativeItem, request: string): void =>
      replace(item, request, (message) => ({ ...message, active: undefined })),
    /** Für die Warteschlange: Sie ging ab oder wurde zurückgenommen. */
    release,
    has: (item: NativeItem): boolean => lapsed(item).length > 0,
    /** Unter welcher Kennung das Handy eine kennt, die inzwischen unter einer neuen im Verlauf steht. */
    arrivedAs: (item: NativeItem): string[] =>
      store.of(sessionOf(item)).flatMap(({ id, request }) => (id !== request && turnOf(item, id) ? [request] : [])),
    /**
     * Schickt eine verfallene noch einmal, mit den Anhängen von damals; jede andere geht unverändert durch. Sie geht als
     * neuer Auftrag, denn den alten kann der Chat schon abgelehnt haben. Genau einmal: Dieselbe Bitte des Handys gilt
     * danach als erledigt.
     */
    async resend(
      item: NativeItem,
      { request, attached, sender }: Resent,
      send: (request: string, attached: RemoteAttached | undefined) => Promise<RemoteReceipt>
    ): Promise<RemoteReceipt> {
      const message = store.of(sessionOf(item)).find((one) => one.request === request)
      if (!message || message.active === 'waits') return send(request, attached)
      if (message.done || (!message.active && hasBegun(item, message.id))) return { value: true }
      if (message.active || !belongs(message, sender)) return { reason: 'changed' }
      const id = randomUUID()
      // Stürzt die App jetzt ab, ist danach offen, ob sie ankam.
      replace(item, request, () => ({ ...message, id, unclear: true, active: 'goes' }))
      const result = await send(id, message.attached ? { ...message.attached, ...attached } : attached)
      const { device } = message
      if ('value' in result) {
        replace(item, request, () => ({ id, request, text: '', device, done: true }))
        forgetOldest(item)
      }
      // Ohne Spur im Verlauf ging nichts hinaus.
      else replace(item, request, () => (turnOf(item, id) ? { ...message, id, unclear: true } : message))
      changed()
      return result
    },
    withdraw(item: NativeItem, request: string, sender: string | undefined): RemoteReceipt {
      if (!find(item, request, sender)) return { reason: 'changed' }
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
