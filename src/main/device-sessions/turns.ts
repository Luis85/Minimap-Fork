/** Ein Auftrag im Verlauf eines Chats, nach seiner Kennung. */
import type { NativeItem } from './sources'

export const turnOf = ({ entry }: NativeItem, id: string) =>
  entry.conversation.history.find(({ commandId }) => commandId === id)
/** Ob der Agent ihn sicher hat; steht er nur da, ist es offen. */
export const hasBegun = (item: NativeItem, id: string): boolean =>
  !!turnOf(item, id)?.events.some(({ kind }) => kind === 'started')
