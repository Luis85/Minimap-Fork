/**
 * Was die App-Daten zu einem gelöschten Chat noch halten (remote-control/382). Welcher Bestand wie räumt, steht in der
 * Tabelle `ports/app-data-stores.ts`; ein neuer mit `key` oder `rows` ohne Schritt hier ist ein Typfehler.
 */
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { identityOf } from '../../../shared/remote/rows'
import { asObject } from '../../../shared/util/as-object'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import { STORES_BY_CHAT, type StoresWith } from '../../ports/app-data-stores'
import type { Profile } from '../../ports/profile'
import type { SessionRemains } from '../../ports/session-remains'
import { writeFailure } from '../../ports/stored-content'

/** Unter diesen Schlüsseln kann ein Chat stehen: seiner Kennung und der einer Zeile in den Listen (`identityOf`). */
const keysOf = (session: string): string[] => [session, identityOf({ kind: 'native', id: session as SessionId })]

/** Unter einer gelöschten Kennung entsteht kein Eintrag mehr, auch nicht aus einer Arbeit, die noch unterwegs war. */
export function withoutDeleted(data: AppData, isDeleted: (session: string) => boolean): AppData {
  const files: ReadonlySet<string> = new Set(STORES_BY_CHAT.map((name) => APP_FILES[name]))
  const sessionIn = (key: string): string => {
    if (!key.startsWith('[')) return key
    try {
      const [kind, id] = JSON.parse(key) as unknown[]
      return kind === 'native' && typeof id === 'string' ? id : key
    } catch {
      return key
    }
  }
  return {
    ...data,
    setKey: (file, key, value) =>
      value !== undefined && files.has(file) && isDeleted(sessionIn(key))
        ? { ok: false, reason: 'io' }
        : data.setKey(file, key, value)
  }
}

type Stores = Pick<
  Profile,
  | 'heldMessages'
  | 'chatWakes'
  | 'chatLinks'
  | 'boardSessions'
  | 'sessionFavorites'
  | 'chatReads'
  | 'chatGroups'
  | 'chatOrder'
  | 'automations'
>

export function sessionRemains(data: AppData, stores: Stores): readonly SessionRemains[] {
  /** Über den Port, nicht an ihm vorbei: Er merkt sich, was er las. */
  const drop: Record<StoresWith<'key'>, (key: string) => boolean> = {
    chatWakes: (key) => stores.chatWakes.save(key, undefined),
    heldMessages: (key) => stores.heldMessages.save(key, []),
    chatLinks: (key) => stores.chatLinks.save(key, []),
    sessionFavorites: (key) => stores.sessionFavorites.mark(key, false),
    chatReads: (key) => stores.chatReads.forget(key as SessionId),
    studioTool: (key) => !writeFailure(data.setKey(APP_FILES.studioTool, key, undefined))
  }
  /** Was in der Datei steht, zählt: Einen Eintrag, den diese Fassung nicht versteht, kennt der Port nicht. */
  const byKey = (name: StoresWith<'key'>): SessionRemains => ({
    name,
    clear(sessions) {
      const read = data.read(APP_FILES[name])
      if (!read.ok) return false
      const there = asObject(read.value)
      const keys = [...sessions].flatMap(keysOf).filter((key) => Object.hasOwn(there, key))
      return keys.map(drop[name]).every(Boolean)
    }
  })
  /** Alter Bestand neben `native-sessions.json`: Nur dieser Eintrag geht, eine kaputte Datei bleibt, wie sie ist. */
  function besideOld(file: AppFile, sessions: ReadonlySet<string>): boolean {
    const written = data.update(
      file,
      (current) => {
        const stored = asObject(current)
        const before = Object.entries(asObject(stored['sessions']))
        const left = before.filter(([id]) => !sessions.has(id))
        return left.length < before.length ? { ...stored, sessions: Object.fromEntries(left) } : undefined
      },
      { onCorrupt: 'preserve' }
    )
    return !writeFailure(written)
  }
  const rows: Record<StoresWith<'rows'>, SessionRemains['clear']> = {
    nativeAutomations(sessions) {
      const all = stores.automations.read()
      if ('reason' in all) return false
      const gone = all.value.filter(({ job }) => sessions.has(job.sessionId))
      return gone.map((row) => 'value' in stores.automations.write(row, row.job.revision, true)).every(Boolean)
    },
    boardSessions(sessions) {
      const read = data.read(APP_FILES.boardSessions)
      if (!read.ok) return false
      return Object.keys(read.value ?? {})
        .map((root) => stores.boardSessions.unlink(root as AbsolutePath, ({ session }) => sessions.has(session)))
        .every(Boolean)
    },
    chatGroups(sessions) {
      if (!data.read(APP_FILES.chatGroups).ok) return false
      const put = [...sessions].flatMap(keysOf).filter((key) => stores.chatGroups.of(key) !== undefined)
      return !put.length || stores.chatGroups.save({ put: { sessions: put, group: undefined } })
    },
    nativeOwnerOptions: (sessions) => besideOld(APP_FILES.nativeOwnerOptions, sessions),
    nativeAllowedBy: (sessions) => besideOld(APP_FILES.nativeAllowedBy, sessions),
    chatOrder(sessions) {
      if (!data.read(APP_FILES.chatOrder).ok) return false
      const gone = new Set([...sessions].flatMap(keysOf))
      const order = stores.chatOrder.list()
      const left = order.filter((key) => !gone.has(key))
      return left.length === order.length || stores.chatOrder.save(left)
    }
  }
  const byRow = (name: StoresWith<'rows'>): SessionRemains => ({ name, clear: rows[name] })
  return [
    // Zuerst, was sonst noch etwas auslöst.
    byKey('chatWakes'),
    byKey('heldMessages'),
    byRow('nativeAutomations'),
    ...STORES_BY_CHAT.filter((name) => name !== 'chatWakes' && name !== 'heldMessages').map(byKey),
    byRow('boardSessions'),
    byRow('chatGroups'),
    byRow('chatOrder'),
    byRow('nativeOwnerOptions'),
    byRow('nativeAllowedBy')
  ]
}
