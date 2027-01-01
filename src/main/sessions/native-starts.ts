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
async function submit(item: Item, ...args: Parameters<Item['start']>) {
  const [draft] = args
  try {
    const reply = await item.start(...args)
    if (
      'reason' in reply &&
      reply.reason === 'storage' &&
      item.entry.conversation.history.some((turn) => turn.commandId === draft.commandId)
    )
      return { reason: 'unclear' } as const
    return reply
  } catch (error) {
    if (item.entry.conversation.history.some((turn) => turn.commandId === draft.commandId))
      return { reason: 'unclear' } as const
    throw error
  }
}

export const nativeStarts = {
  open(store: Pick<NativeSessions, 'open'>, ...args: Parameters<NativeSessions['open']>) {
    return store.open(...args)
  },
  linked(store: Pick<NativeSessions, 'openLinked'>, ...args: Parameters<NativeSessions['openLinked']>) {
    return store.openLinked(...args)
  },
  fork(store: Pick<NativeSessions, 'fork'>, ...args: Parameters<NativeSessions['fork']>) {
    return store.fork(...args)
  },
  submit,
  discard,
  async send(...args: Parameters<typeof startNative>) {
    const [item, draft] = args
    const reply = await startNative(...args)
    if (
      'reason' in reply &&
      reply.reason === 'storage' &&
      item.entry.conversation.history.some((turn) => turn.commandId === draft.commandId)
    )
      return { reason: 'unclear' } as const
    return reply
  }
}
