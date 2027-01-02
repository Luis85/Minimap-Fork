/** Die wartenden Nachrichten vom Handy (remote-control/157): `userData/held-messages.json`, je nativem Chat ein Schlüssel. */
import * as v from 'valibot'
import { remoteMention } from '../../../shared/remote/mentions'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { HeldMessage, HeldMessages } from '../../ports/held-messages'
import { contentOf, writeFailure } from '../../ports/stored-content'

const stored = v.object({
  request: v.string(),
  id: v.string(),
  text: v.string(),
  device: v.optional(v.string()),
  mentions: v.optional(v.array(remoteMention)),
  images: v.optional(v.number()),
  files: v.optional(v.array(v.string())),
  unclear: v.optional(v.literal(true)),
  done: v.optional(v.literal(true))
})

export function jsonHeldMessages(data: Pick<AppData, 'read' | 'setKey'>): HeldMessages {
  const file = APP_FILES.heldMessages
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: Map<string, readonly HeldMessage[]> | undefined
  function known(): Map<string, readonly HeldMessage[]> {
    if (kept) return kept
    const read = data.read(file)
    const found = new Map<string, readonly HeldMessage[]>()
    for (const [session, value] of Object.entries(contentOf(read) ?? {})) {
      const messages = (Array.isArray(value) ? value : []).flatMap((one: unknown): HeldMessage[] => {
        const message = v.safeParse(stored, one)
        return message.success ? [{ ...message.output, restarted: true }] : []
      })
      if (messages.length) found.set(session, messages)
    }
    if (read.ok) kept = found
    return found
  }
  return {
    sessions: () => [...known().keys()],
    of: (session) => known().get(session) ?? [],
    save(session, messages) {
      const now = known()
      kept = now
      if (messages.length) now.set(session, messages)
      else now.delete(session)
      const plain = messages.map(({ attached: _attached, active: _active, restarted: _restarted, ...rest }) => rest)
      return !writeFailure(data.setKey(file, session, plain.length ? plain : undefined))
    }
  }
}
