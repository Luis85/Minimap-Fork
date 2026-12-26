/**
 * Eigene Gruppen vom Handy (remote-control/120). Sie ändern an den Sessions nichts: Es geht auch, wo das Handy nur
 * liest. Ob ein Name gilt, entscheidet der Rechner, denn mehrere Geräte ändern dieselben Gruppen.
 */
import { randomUUID } from 'node:crypto'
import type { RemoteGroupDone, RemoteGroupOrder } from '../../shared/remote/groups'
import { identityOf } from '../../shared/remote/rows'
import type { Session } from '../../shared/session'
import type { ChatGroups, ChatGroupsChange } from '../ports/chat-groups'
import type { Disposable } from '../ports/disposable'
import type { RemoteGroups } from '../ports/remote-control'

/** Groß und klein, Leerraum und die Schreibweise von Umlauten machen keinen anderen Namen. */
const tidy = (name: string): string => name.normalize('NFC').replace(/\s+/gu, ' ').trim()
const same = (a: string, b: string): boolean => tidy(a).toLowerCase() === tidy(b).toLowerCase()

export function groupAccess(
  store: ChatGroups,
  sessionOf: (id: string) => Session | undefined,
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
) {
  const listeners = new Set<() => void>()
  /** Ein Gespräch: die Chats, die es noch gibt. */
  const sessionsOf = (ids: readonly string[]): string[] =>
    ids.flatMap((id) => {
      const session = sessionOf(id)
      return session ? [identityOf(session)] : []
    })
  /** Der Name, wie er gespeichert wird; `but`: Diese Gruppe darf ihn schon tragen. */
  function named(wanted: string, but?: string): { name: string } | { reason: 'empty' | 'taken' } {
    const name = tidy(wanted)
    if (!name) return { reason: 'empty' }
    return store.list().some((group) => group.id !== but && same(group.name, name)) ? { reason: 'taken' } : { name }
  }
  function create({ name: wanted, sessions: ids }: Extract<RemoteGroupOrder, { do: 'create' }>) {
    const valid = named(wanted)
    if ('reason' in valid) return valid
    const sessions = sessionsOf(ids ?? [])
    if (ids && !sessions.length) return { reason: 'gone' as const }
    const group = randomUUID()
    return { groups: [...store.list(), { id: group, ...valid }], ...(ids && { put: { sessions, group } }) }
  }
  function rename({ group: id, name: wanted }: Extract<RemoteGroupOrder, { do: 'rename' }>) {
    const valid = named(wanted, id)
    if ('reason' in valid) return valid
    return { groups: store.list().map((group) => (group.id === id ? { id, ...valid } : group)) }
  }
  function put({ sessions: ids, group }: Extract<RemoteGroupOrder, { do: 'put' }>) {
    const sessions = sessionsOf(ids)
    return sessions.length ? { put: { sessions, group } } : { reason: 'gone' as const }
  }
  /** Was zu speichern ist, oder warum nicht. */
  function changeFor(order: RemoteGroupOrder): ChatGroupsChange | { reason: 'empty' | 'taken' | 'gone' } {
    const group = 'group' in order ? order.group : undefined
    if (group !== undefined && !store.list().some(({ id }) => id === group)) return { reason: 'gone' }
    if (order.do === 'create') return create(order)
    if (order.do === 'rename') return rename(order)
    if (order.do === 'put') return put(order)
    return { groups: store.list().filter(({ id }) => id !== group) }
  }
  const access: RemoteGroups = {
    list: () => [...store.list()].sort((a, b) => a.name.localeCompare(b.name)),
    order(order, authorized): RemoteGroupDone {
      if (!current() || !authorized()) return { reason: 'gone' }
      const change = changeFor(order)
      if ('reason' in change) return change
      if (!store.save(change)) return { reason: 'failed' }
      listeners.forEach((listener) => listener())
      return {}
    }
  }
  return {
    access,
    of: (session: Session): string | undefined => store.of(identityOf(session)),
    /** Die anderen Geräte laden ihre Liste neu. */
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
}
