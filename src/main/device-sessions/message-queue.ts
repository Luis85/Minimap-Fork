/**
 * Alle Nachrichten vom Handy, die noch nicht beim Agenten sind: die wartenden (`waiting-messages.ts`) und die verfallenen
 * (`lapsed-messages.ts`, remote-control/157). Wer den Chat zeigt oder etwas zurücknimmt, muss sie nicht unterscheiden.
 */
import type { RemoteReceipt, RemoteRow, RemoteView } from '../../shared/remote'
import type { Disposable } from '../ports/disposable'
import { lapsedMessages } from './lapsed-messages'
import type { NativeItem, RemoteSources } from './sources'
import { waitingMessages } from './waiting-messages'

export type MessageQueue = ReturnType<typeof messageQueue>

export function messageQueue({ heldMessages: store, devices }: Pick<RemoteSources, 'heldMessages' | 'devices'>) {
  const isPaired = (device: string): boolean => !!devices?.list().some(({ id }) => id === device)
  const lapsed = lapsedMessages({ store, isPaired })
  const waiting = waitingMessages(lapsed)
  return {
    /** `has` und `any` zählen nur wartende: Eine verfallene hält weder die nächste Nachricht noch ein Update auf. */
    ...waiting,
    resend: lapsed.resend,
    /** Ob der Nutzer über eine davon noch entscheidet. */
    isOpen: (item: NativeItem): boolean => waiting.has(item) || lapsed.has(item),
    onChanged(listener: () => void): Disposable {
      const parts = [waiting.onChanged(listener), lapsed.onChanged(listener)]
      return { dispose: () => parts.forEach((part) => part.dispose()) }
    },
    withdraw(item: NativeItem, id: string, sender?: string): RemoteReceipt {
      const done = waiting.withdraw(item, id, sender)
      return 'value' in done ? done : lapsed.withdraw(item, id, sender)
    },
    statusOf: (item: NativeItem, status: RemoteRow['status']): RemoteRow['status'] =>
      lapsed.statusOf(item, waiting.statusOf(item, status)),
    countOf: (item: NativeItem): Pick<RemoteRow, 'waits' | 'lapsed'> => ({
      ...waiting.countOf(item),
      ...lapsed.countOf(item)
    }),
    viewOf: (item: NativeItem): Pick<RemoteView, 'waiting' | 'lapsed'> => ({
      ...waiting.viewOf(item),
      ...lapsed.viewOf(item)
    })
  }
}
