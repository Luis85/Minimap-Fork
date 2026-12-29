/** Was sich aus dem Register aller nativen Chats lesen lässt, ohne einen davon zu ändern. */
import type { SessionId } from '../../shared/brands'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeConversation } from './native-conversation'
import type { NativeEntry } from './native-store'

type Registry = NativeReply<Map<SessionId, NativeConversation>>

export const entriesIn = (all: Registry): NativeReply<NativeEntry[]> =>
  'reason' in all ? all : { value: Array.from(all.value.values(), (item) => item.entry) }

/** Die Chats, in denen eine gemerkte Erlaubnis gilt. */
export const allowingIn = (all: Registry): NativeConversation[] =>
  'reason' in all ? [] : Array.from(all.value.values()).filter((item) => item.grants().length > 0)
