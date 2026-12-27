/** Die eigene Reihenfolge der Chats (remote-control/210): `userData/chat-order.json` mit einer Liste `order`. */
import * as v from 'valibot'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { ChatOrder } from '../../ports/chat-order'
import { contentOf, writeFailure } from '../../ports/stored-content'

const stored = v.fallback(v.object({ order: v.fallback(v.array(v.unknown()), []) }), { order: [] })

export function jsonChatOrder(data: Pick<AppData, 'read' | 'setKey'>): ChatOrder {
  const file = APP_FILES.chatOrder
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: readonly string[] | undefined
  return {
    list() {
      if (kept) return kept
      const read = data.read(file)
      const { order } = v.parse(stored, contentOf(read))
      const found = [...new Set(order.filter((id) => typeof id === 'string'))]
      if (read.ok) kept = found
      return found
    },
    save(order) {
      if (writeFailure(data.setKey(file, 'order', [...order]))) return false
      kept = [...order]
      return true
    }
  }
}
