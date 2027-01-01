import { sessionControl } from './session-control'
/** Native Aufträge des Session-Dienstes. Der Aufrufer prüft seine Rechte bis zur Übergabe. */
import type { NativeSessions } from './native-sessions'
import type { NativeConversation } from './native-conversation'
import { startNative } from './start-native'

type Store = Pick<NativeSessions, 'deleteHistory'>
type Item = NativeConversation

/** Ein bereits übergebener Auftrag kann trotz Speicherfehler laufen. Nur leere Chats aufräumen. */
async function discard(store: Store, item: Item) {
  const { environment, conversation } = item.entry
  if (conversation.history.length || item.running()) return false
  const closed = await sessionControl.stop('native', item)
  if ('reason' in closed || conversation.history.length) return false
  const removed = store.deleteHistory(environment, conversation.snapshot.sessionId)
  return 'value' in removed
}

/** Der erste Auftrag benutzt dasselbe Startprotokoll wie ein Folgeauftrag. */
async function deliver<T extends object>(item: Item, commandId: string | undefined, send: () => Promise<T>) {
  const recorded = () =>
    commandId !== undefined && item.entry.conversation.history.some((turn) => turn.commandId === commandId)
  try {
    const reply = await send()
    if ('reason' in reply && reply.reason === 'storage' && recorded()) return { reason: 'unclear' } as const
    return reply
  } catch (error) {
    if (recorded()) {
      return { reason: 'unclear' } as const
    }
    throw error
  }
}

async function first<T extends object>(store: Store, item: Item, send: () => Promise<T>, removed?: () => void) {
  const result = await send()
  if ('reason' in result && result.reason !== 'unclear' && result.reason !== 'unknown' && (await discard(store, item)))
    removed?.()
  return result
}
export const nativeStarts = {
  first,
  open(store: Pick<NativeSessions, 'open'>, ...args: Parameters<NativeSessions['open']>) {
    return store.open(...args)
  },
  linked(store: Pick<NativeSessions, 'openLinked'>, ...args: Parameters<NativeSessions['openLinked']>) {
    return store.openLinked(...args)
  },
  fork(store: Pick<NativeSessions, 'fork'>, ...args: Parameters<NativeSessions['fork']>) {
    return store.fork(...args)
  },
  submit(item: Item, ...args: Parameters<Item['start']>) {
    return deliver(item, args[0].commandId, () => item.start(...args))
  },
  discard,
  send: sendNative
}
// Fenster und Geräte erhalten die ursprüngliche Fehlermeldung. Der Kontext verbucht
// den Ausgang über seinen eigenen Übergabebeleg in startNative.
export function sendNative(...args: Parameters<typeof startNative>) {
  return startNative(...args)
}
