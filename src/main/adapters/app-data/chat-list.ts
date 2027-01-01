/**
 * Wie der Nutzer seine Sessions ordnet (remote-control/382): Favorit, Gelesen, Gruppe, Agent und Reihenfolge in einer Datei,
 * `userData/chat-list.json`. Vorher waren es vier; die übernimmt sie einmal und lässt sie liegen. Eine beendete Session
 * behält ihren Eintrag: Setzt sie jemand fort, steht sie wieder da, wo sie war. Er geht erst mit dem gelöschten Chat.
 */
import * as v from 'valibot'
import type { SessionId } from '../../../shared/brands'
import { identityOf } from '../../../shared/remote/rows'
import { asObject } from '../../../shared/util/as-object'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { ChatGroups, ChatGroupsChange } from '../../ports/chat-groups'
import type { ChatOrder } from '../../ports/chat-order'
import type { ChatReadStore } from '../../ports/chat-reads'
import type { SessionAgents } from '../../ports/session-agents'
import type { SessionFavorites } from '../../ports/session-favorites'
import { usableContent, writeFailure } from '../../ports/stored-content'

const FORMAT = 1
/** Jeder Teil gilt für sich: Ein kaputter Wert kostet nicht die übrigen. */
const part = <Of extends v.GenericSchema>(schema: Of) => v.fallback(v.optional(schema), undefined)
const position = v.pipe(v.number(), v.safeInteger())
/** Was eine neuere Fassung ergänzt, bleibt beim Schreiben stehen. */
const entry = v.looseObject({
  favorite: part(v.literal(true)),
  group: part(v.pipe(v.string(), v.nonEmpty())),
  /** Die Nummer des letzten gesehenen Ereignisses. */
  read: part(position),
  /** Die Adresse des Agenten, zu dem sie gehört (remote-control/535). */
  agent: part(v.pipe(v.string(), v.nonEmpty()))
})
const named = v.pipe(
  v.fallback(v.record(v.string(), v.unknown()), {}),
  v.transform((all) =>
    Object.fromEntries(
      Object.entries(all).filter((one): one is [string, string] => typeof one[1] === 'string' && one[1] !== '')
    )
  )
)
const list = v.looseObject({
  /** Seit wann Minimap „Gelesen“ führt (ms seit 1970). */
  since: part(position),
  /** Der Name je Gruppe. */
  groups: named,
  order: v.pipe(
    v.fallback(v.array(v.unknown()), []),
    v.transform((all) => [...new Set(all.filter((one) => typeof one === 'string'))])
  ),
  /** Je Zeile der Liste (`identityOf`). */
  sessions: v.fallback(v.record(v.string(), v.fallback(entry, {})), {})
})
type Entry = v.InferOutput<typeof entry>
type List = v.InferOutput<typeof list>

/** Was in einer Gruppe lag, die es nicht mehr gibt, liegt in keiner. */
const groupIn = ({ groups, sessions }: List, session: string): string | undefined => {
  const group = own(sessions, session)?.group
  return group !== undefined && Object.hasOwn(groups, group) ? group : undefined
}
const own = <T>(all: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.hasOwn(all, key) ? all[key] : undefined
const readRow = (session: SessionId): string => identityOf({ kind: 'native', id: session })

/** Ändert diese Angaben einer Session; ohne eine einzige geht ihr Eintrag. */
function withEntry(before: List, session: string, change: Partial<Entry>): List {
  const { [session]: _before, ...sessions } = before.sessions
  const next: Entry = { ...own(before.sessions, session), ...change }
  if (Object.values(next).some((value) => value !== undefined)) sessions[session] = next
  return { ...before, sessions }
}

function regrouped(before: List, { groups, put }: ChatGroupsChange): List {
  let next = groups ? { ...before, groups: Object.fromEntries(groups.map(({ id, name }) => [id, name])) } : before
  for (const session of put?.sessions ?? []) next = withEntry(next, session, { group: put?.group })
  for (const session of Object.keys(next.sessions))
    if (own(next.sessions, session)?.group !== groupIn(next, session))
      next = withEntry(next, session, { group: undefined })
  return next
}

/** Die vier Dateien von vorher. `undefined`: Eine ließ sich gerade nicht lesen; dann übernimmt sie der nächste Versuch. */
function fromOld(data: Pick<AppData, 'read'>): List | undefined {
  const names = ['sessionFavorites', 'chatReads', 'chatGroups', 'chatOrder'] as const
  const reads = names.map((name) => usableContent(data.read(APP_FILES[name])))
  const contents = reads.flatMap((read) => (read.reason ? [] : [read.value ?? {}]))
  if (contents.length < names.length) return undefined
  const [favorites, reading, groups, order] = contents
  const { since, ...read } = reading!
  let found = v.parse(list, { since, groups: groups!['groups'], order: order!['order'], sessions: {} })
  const add = (all: unknown, name: 'favorite' | 'group' | 'read', key = (id: string) => id) => {
    for (const [id, value] of Object.entries(asObject(all)))
      found = withEntry(found, key(id), { [name]: v.parse(entry.entries[name], value) })
  }
  add(favorites, 'favorite')
  add(groups!['sessions'], 'group')
  add(read, 'read', (id) => readRow(id as SessionId))
  return found
}

interface ChatList {
  sessionFavorites: SessionFavorites
  chatReads: ChatReadStore
  chatGroups: ChatGroups
  chatOrder: ChatOrder
  sessionAgents: SessionAgents
  /** Nimmt die Einträge dieser Zeilen weg. `false`: Es steht vielleicht noch etwas da. */
  forget(sessions: ReadonlySet<string>): boolean
  /** Die Datei war kaputt: Es gilt, was die vier von vorher noch sagen. */
  wasBroken(): boolean
}

export function jsonChatList(data: Pick<AppData, 'read' | 'update'>, now: () => number = Date.now): ChatList {
  const file = APP_FILES.chatList
  const began = now()
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: List | undefined
  let isBroken = false

  function save(next: List): boolean {
    if (writeFailure(data.update(file, () => ({ ...next, format: FORMAT })))) return false
    kept = next
    return true
  }
  /** `undefined`: gerade nicht zu lesen. Dann steht in der Liste nichts, und zu speichern ist auch nichts. */
  function known(): List | undefined {
    if (kept) return kept
    const read = data.read(file)
    const usable = usableContent(read)
    if (usable.reason || Number(usable.value?.['format'] ?? FORMAT) > FORMAT) return undefined
    // Auch statt einer kaputten: Ein älterer Stand ist mehr als keiner. Das Speichern legt sie beiseite.
    const isNew = !usable.value
    const found = usable.value ? v.parse(list, usable.value) : fromOld(data)
    if (!found) return undefined
    isBroken = !read.ok
    // Ohne Anfang gilt alles Vorhandene als gelesen.
    kept = { ...found, since: found.since ?? began }
    if (isNew) save(kept)
    return kept
  }
  function change(next: (before: List) => List): boolean {
    const before = known()
    return !!before && save(next(before))
  }
  const entryOf = (session: string): Entry | undefined => own(known()?.sessions ?? {}, session)

  return {
    wasBroken: () => !!known() && isBroken,
    sessionFavorites: {
      has: (session) => entryOf(session)?.favorite === true,
      mark: (session, on) => change((before) => withEntry(before, session, { favorite: on || undefined }))
    },
    chatReads: {
      since: () => known()?.since ?? began,
      of: (session) => entryOf(readRow(session))?.read,
      mark: (session, sequence) => change((before) => withEntry(before, readRow(session), { read: sequence }))
    },
    chatGroups: {
      list: () => Object.entries(known()?.groups ?? {}).map(([id, name]) => ({ id, name })),
      of(session) {
        const all = known()
        return all && groupIn(all, session)
      },
      save: (next) => change((before) => regrouped(before, next))
    },
    chatOrder: {
      list: () => known()?.order ?? [],
      save: (order) => change((before) => ({ ...before, order: [...order] }))
    },
    sessionAgents: {
      of: (session) => entryOf(session)?.agent,
      assign: (sessions, agent) =>
        change((before) => sessions.reduce((list, session) => withEntry(list, session, { agent }), before))
    },
    forget(sessions) {
      const before = known()
      if (!before) return false
      const order = before.order.filter((id) => !sessions.has(id))
      const left = Object.entries(before.sessions).filter(([id]) => !sessions.has(id))
      if (order.length === before.order.length && left.length === Object.keys(before.sessions).length) return true
      return save({ ...before, order, sessions: Object.fromEntries(left) })
    }
  }
}
