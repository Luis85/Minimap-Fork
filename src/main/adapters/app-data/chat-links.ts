/** Was Agenten an ihren Chats verknüpft haben (remote-control/238): `userData/chat-links.json`, je Session ein Schlüssel. */
import * as v from 'valibot'
import { linkRef } from '../../../shared/sessions/chat-links'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { LinkMark, LinkMarks } from '../../ports/chat-links'
import { contentOf, writeFailure } from '../../ports/stored-content'

const list = v.fallback(v.array(v.unknown()), [])
const stored = v.object({ ...linkRef, title: v.string() })

export function jsonChatLinks(data: Pick<AppData, 'read' | 'setKey'>): LinkMarks {
  const file = APP_FILES.chatLinks
  const listeners = new Set<(session: string) => void>()
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: Map<string, readonly LinkMark[]> | undefined
  function known(): Map<string, readonly LinkMark[]> {
    if (kept) return kept
    const read = data.read(file)
    const found = new Map(
      Object.entries(contentOf(read) ?? {}).map(([session, value]) => {
        const links = v.parse(list, value).flatMap((one) => {
          const link = v.safeParse(stored, one)
          return link.success ? [link.output] : []
        })
        return [session, links] as const
      })
    )
    if (read.ok) kept = found
    return found
  }
  return {
    of: (session) => known().get(session) ?? [],
    save(session, links) {
      if (writeFailure(data.setKey(file, session, links.length ? links : undefined))) return false
      if (links.length) known().set(session, links)
      else known().delete(session)
      listeners.forEach((listener) => listener(session))
      return true
    },
    onSaved(listener) {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
}
