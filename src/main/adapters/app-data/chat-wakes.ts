/** Die geweckten Chats (remote-control/124, 138, 139): `userData/chat-wakes.json`, je nativem Chat ein Schlüssel. */
import * as v from 'valibot'
import { absolutePathSchema, eventIdSchema } from '../../../shared/brands'
import { whereSchema } from '../../../shared/contract/events/where'
import { wakeTime } from '../../../shared/remote'
import { linkRef } from '../../../shared/sessions/chat-links'
import { wokenBy } from '../../../shared/sessions/woken-by'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { ChatWake, ChatWakes } from '../../ports/chat-wakes'
import { contentOf, writeFailure } from '../../ports/stored-content'

const fileWake = v.object({
  file: v.string(),
  text: v.string(),
  seen: v.string(),
  sent: v.optional(v.object({ id: v.string(), content: v.string() })),
  ids: v.array(v.string()),
  by: v.optional(v.string())
})
const linksHeard = v.object({
  links: v.union([v.literal('all'), v.object(linkRef)]),
  only: v.optional(v.array(v.string())),
  heard: v.array(
    v.object({ ...linkRef, since: v.number(), events: v.array(v.object({ event: v.string(), where: whereSchema })) })
  ),
  over: v.array(v.string())
})
const subscription = v.object({
  id: v.string(),
  to: v.union([
    v.object({ event: v.string(), where: v.optional(whereSchema) }),
    v.object({ file: v.string(), seen: v.string() }),
    linksHeard
  ]),
  once: v.boolean(),
  since: v.number(),
  until: v.number()
})
const woken = v.array(v.object({ id: v.string(), at: v.number() }))
const eventWakes = v.object({
  environment: absolutePathSchema,
  allowed: v.boolean(),
  by: v.optional(v.string()),
  outsiders: v.optional(v.boolean()),
  items: v.array(subscription),
  news: v.array(
    v.object({
      ...{ id: v.string(), subscription: v.string(), line: v.string() },
      links: v.optional(v.array(v.string())),
      by: v.optional(v.fallback(v.optional(wokenBy), undefined))
    })
  ),
  heads: v.optional(v.array(v.object({ event: v.string(), branch: v.string(), commit: v.string() }))),
  cursor: v.optional(v.object({ id: eventIdSchema, at: v.number() })),
  sent: v.optional(v.object({ id: v.string(), news: v.array(v.string()) })),
  again: v.optional(v.object({ id: v.string(), at: v.number(), reason: v.string() })),
  woken
})
const dailyWake = v.object({
  time: wakeTime,
  text: v.string(),
  since: v.number(),
  sent: v.optional(v.object({ id: v.string(), at: v.number() })),
  woken,
  by: v.optional(v.string())
})
const stored = v.union([
  // Bis 138 stand die Datei ohne Hülle da.
  v.pipe(
    fileWake,
    v.transform((file): ChatWake => ({ file }))
  ),
  v.object({ file: v.optional(fileWake), daily: v.optional(dailyWake), events: v.optional(eventWakes) })
])

export function jsonChatWakes(data: Pick<AppData, 'read' | 'setKey'>): ChatWakes {
  const file = APP_FILES.chatWakes
  const listeners = new Set<() => void>()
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
      const kept = wake?.file || wake?.daily || wake?.events ? wake : undefined
      if (writeFailure(data.setKey(file, session, kept))) return false
      if (kept) known().set(session, kept)
      else known().delete(session)
      listeners.forEach((listener) => listener())
      return true
    },
    onSaved(listener) {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
}
