/**
 * Welche Chats Ungelesenes haben (remote-control/294): Der Agent hat geschrieben oder gefragt, seit zuletzt jemand das Ende
 * sah, am Handy oder am Rechner. Eigene Nachrichten, Werkzeuge, Weckungen und Statuswechsel zählen nicht. Solange er
 * arbeitet, zählt nur seine offene Frage: Was er unterwegs schreibt, ist noch keine Antwort.
 */
import { openRequests, type NativeEvent } from '../../shared/sessions/native-session'
import type { ChatReadStore } from '../ports/chat-reads'
import type { Disposable } from '../ports/disposable'
import type { NativeEntry } from '../ports/native-history'

type Chat = Pick<NativeEntry, 'conversation'>

const asks = (event: NativeEvent): boolean => event.kind === 'requested' && !event.request.automatic
const says = (event: NativeEvent): boolean => event.kind === 'text-delta' || asks(event)

/** Die letzte Runde bis `upTo`, in der ein Ereignis zählt, und dessen Nummer. */
function lastSaid(
  { conversation: { history } }: Chat,
  counts: (event: NativeEvent, isLatest: boolean) => boolean,
  upTo = Infinity
): { sequence: number; at: number } | undefined {
  for (let at = history.length - 1; at >= 0; at--) {
    const { events, submittedAt = 0 } = history[at]!
    const event = events.findLast((one) => one.sequence <= upTo && counts(one, at === history.length - 1))
    if (event) return { sequence: event.sequence, at: submittedAt }
  }
  return undefined
}

export function createChatReads(store: ChatReadStore) {
  const listeners = new Set<() => void>()
  // Gleich beim Start: Was von jetzt an kommt, ist neu.
  store.since()

  function isUnread(chat: Chat): boolean {
    const { snapshot } = chat.conversation
    const open = snapshot.phase === 'active' && openRequests(snapshot).map(({ requestId }) => requestId)
    const last = lastSaid(chat, (event, isLatest) => {
      if (!open || !isLatest) return says(event)
      return asks(event) && event.kind === 'requested' && open.includes(event.request.requestId)
    })
    if (!last) return false
    const read = store.of(snapshot.sessionId)
    return read === undefined ? last.at > store.since() : last.sequence > read
  }
  return {
    isUnread,
    /** Bis `sequence` war alles zu sehen. Nur vorwärts, und nie weiter, als der Chat ist. */
    mark(chat: Chat, sequence: number): boolean {
      const { snapshot } = chat.conversation
      const upTo = Math.min(sequence, snapshot.sequence)
      const said = lastSaid(chat, says, upTo)
      if (!said || said.sequence <= (store.of(snapshot.sessionId) ?? -1)) return true
      const before = isUnread(chat)
      if (!store.mark(snapshot.sessionId, upTo)) return false
      if (before !== isUnread(chat)) listeners.forEach((listener) => listener())
      return true
    },
    /** Die Listen der Geräte laden neu. */
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
}
export type ChatReads = ReturnType<typeof createChatReads>
