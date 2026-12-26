/** Die geweckten Chats (remote-control/124): `userData/chat-wakes.json`, je nativem Chat ein Schlüssel. */
import * as v from 'valibot'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { ChatWake, ChatWakes } from '../../ports/chat-wakes'
import { contentOf, writeFailure } from '../../ports/stored-content'

const stored = v.object({
  file: v.string(),
  text: v.string(),
  seen: v.string(),
  sent: v.optional(v.object({ id: v.string(), content: v.string() })),
  ids: v.array(v.string())
})

export function jsonChatWakes(data: Pick<AppData, 'read' | 'setKey'>): ChatWakes {
  const file = APP_FILES.chatWakes
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: Map<string, ChatWake> | undefined
  function known(): Map<string, ChatWake> {
    if (kept) return kept
    const read = data.read(file)
    const found = new Map<string, ChatWake>()
    for (const [session, value] of Object.entries(contentOf(read) ?? {})) {
      const wake = v.safeParse(stored, value)
      if (wake.success) found.set(session, wake.output)
    }
    if (read.ok) kept = found
    return found
  }
  return {
    of: (session) => known().get(session),
    sessions: () => [...known().keys()],
    save(session, wake) {
      if (writeFailure(data.setKey(file, session, wake))) return false
      if (wake) known().set(session, wake)
      else known().delete(session)
      return true
    }
  }
}
