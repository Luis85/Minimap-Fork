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
  const closed = await item.close()
  if ('reason' in closed || conversation.history.length) return false
  const removed = store.deleteHistory(environment, conversation.snapshot.sessionId)
  return 'value' in removed
}

/** Der erste Auftrag benutzt dasselbe Startprotokoll wie ein Folgeauftrag. */
async function deliver<T extends object>(
  item: Item,
  commandId: string | undefined,
  send: () => Promise<T>,
  onUnclear?: (error: unknown) => void
) {
  const recorded = () =>
    commandId !== undefined && item.entry.conversation.history.some((turn) => turn.commandId === commandId)
  try {
    const reply = await send()
    if ('reason' in reply && reply.reason === 'storage' && recorded()) return { reason: 'unclear' } as const
    return reply
  } catch (error) {
    if (recorded()) {
      onUnclear?.(error)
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
export function sendNative(
  item: Item,
  draft: Parameters<typeof startNative>[1],
  options: Parameters<typeof startNative>[2] & { onUnclear?: (error: unknown) => void }
) {
  return deliver(item, draft.commandId, () => startNative(item, draft, options), options.onUnclear)
}
