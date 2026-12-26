/**
 * Die eigenen Gruppen für Chats (remote-control/120): `userData/chat-groups.json` mit den Namen der Gruppen und der
 * Gruppe je Session. Eine beendete Session behält ihren Eintrag: Setzt sie jemand fort, liegt sie wieder dort.
 */
import * as v from 'valibot'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { ChatGroups, ChatGroupsChange } from '../../ports/chat-groups'
import { contentOf, writeFailure } from '../../ports/stored-content'

const texts = v.fallback(v.record(v.string(), v.unknown()), {})
const stored = v.fallback(v.object({ groups: texts, sessions: texts }), { groups: {}, sessions: {} })

interface Known {
  groups: Map<string, string>
  sessions: Map<string, string>
}

function knownIn(content: unknown): Known {
  const { groups, sessions } = v.parse(stored, content)
  const named = (from: Record<string, unknown>) =>
    Object.entries(from).flatMap(([key, value]) => (typeof value === 'string' && value ? [[key, value] as const] : []))
  const names = new Map(named(groups))
  // Was in einer Gruppe lag, die es nicht mehr gibt, liegt in keiner.
  return { groups: names, sessions: new Map(named(sessions).filter(([, group]) => names.has(group))) }
}

function changed(before: Known, { groups, put }: ChatGroupsChange): Known {
  const names = groups ? new Map(groups.map(({ id, name }) => [id, name])) : before.groups
  const sessions = new Map(before.sessions)
  for (const session of put?.sessions ?? []) {
    if (put?.group === undefined) sessions.delete(session)
    else sessions.set(session, put.group)
  }
  return { groups: names, sessions: new Map([...sessions].filter(([, group]) => names.has(group))) }
}

export function jsonChatGroups(data: Pick<AppData, 'read' | 'update'>): ChatGroups {
  const file = APP_FILES.chatGroups
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: Known | undefined
  function known(): Known {
    if (kept) return kept
    const read = data.read(file)
    const found = knownIn(contentOf(read))
    if (read.ok) kept = found
    return found
  }
  return {
    list: () => [...known().groups].map(([id, name]) => ({ id, name })),
    of: (session) => known().sessions.get(session),
    save(change) {
      let next: Known | undefined
      const written = data.update(file, (current) => {
        next = changed(knownIn(current), change)
        return { groups: Object.fromEntries(next.groups), sessions: Object.fromEntries(next.sessions) }
      })
      if (writeFailure(written)) return false
      kept = next
      return true
    }
  }
}
