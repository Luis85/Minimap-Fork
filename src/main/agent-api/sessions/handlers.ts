import type { SessionCommands } from './commands'
/** Ein Stand für Liste, Einzelabfrage und Strom. Nur der Verlauf fragt das Backend nach Inhalt. */
import type {
  sessionsGet,
  sessionsList,
  sessionsRead,
  sessionsWatch
} from '../../../shared/agent-api/operations/read-sessions'
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import type { HistoryEntry } from '../../../shared/session'
import type { SessionRecord } from '../../../shared/sessions/session-record'
import type { Disposable } from '../../ports/disposable'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'

export interface SessionReaders {
  native?(): import('../../ports/session-turns').SessionTurns
  files?: Pick<import('../../ports/environment-files').EnvironmentFiles, 'dataFolder' | 'readText'>
  lookup?(root: AbsolutePath, id: SessionId): Promise<SessionRecord | undefined>
  hidden?(): Promise<ReadonlySet<SessionId>>
  commands?: SessionCommands
  register: {
    get(id: SessionId): SessionRecord | undefined
    snapshot(): { seq: number; records: SessionRecord[] }
    subscribe(listener: (row: SessionRecord) => void): Disposable
  }
  refresh(environment: AbsolutePath): Promise<void>
  history(environment: AbsolutePath, id: SessionId, kind: SessionRecord['kind']): Promise<readonly HistoryEntry[]>
}

function summary(row: SessionRecord) {
  const { id, kind, title, holder, lifecycle, activity, backend, origin } = row
  return {
    id,
    kind,
    title,
    holder,
    lifecycle,
    activity,
    provider: backend.provider,
    automatic: !!origin.automatic,
    ...(origin.source && { origin: origin.source })
  }
}
const unavailable = { reason: 'unavailable' } as const
const missing = { reason: 'not-found' } as const
function shorten(entry: HistoryEntry, length: number) {
  const text = entry.kind === 'tool' ? entry.name : entry.text
  const role = entry.kind === 'tool' ? 'tool' : entry.role
  return { role, text: text.slice(0, length), truncated: text.length > length } as const
}
export function sessionHandlers(parts?: SessionReaders) {
  async function find(environment: AbsolutePath, id: SessionId) {
    if (parts?.lookup) return parts.lookup(environment, id)
    await parts?.refresh(environment)
    const row = parts?.register.get(id)
    return row?.place.environment === environment ? row : undefined
  }
  const list: OperationHandler<typeof sessionsList> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (!parts) return unavailable
      await parts.refresh(caller.environment)
      const hidden = await parts.hidden?.()
      const rows = parts.register
        .snapshot()
        .records.filter(
          (row) =>
            row.place.environment === caller.environment &&
            (row.kind !== 'terminal' || !row.backend.handles.some((handle) => hidden?.has(handle))) &&
            (input.cursor === undefined || row.id > input.cursor) &&
            (input.kind === undefined || row.kind === input.kind) &&
            (input.provider === undefined || row.backend.provider === input.provider) &&
            (input.origin === undefined || row.origin.source === input.origin)
        )
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      const sessions = rows.slice(0, input.limit).map(summary)
      return { ok: true, value: { sessions, ...(rows.length > input.limit && { cursor: sessions.at(-1)?.id }) } }
    }
  }
  const get: OperationHandler<typeof sessionsGet> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (!parts) return unavailable
      const row = await find(caller.environment, input.session)
      return row ? { ok: true, value: summary(row) } : missing
    }
  }
  const watch: StreamHandler<typeof sessionsWatch> = {
    scope: callerScope,
    async open({ caller }) {
      if (!parts) return unavailable
      await parts.refresh(caller.environment)
      const visible = (row: SessionRecord) => row.place.environment === caller.environment
      return {
        snapshot() {
          const { seq, records } = parts.register.snapshot()
          return { seq, value: records.filter(visible).map(summary) }
        },
        subscribe(listener) {
          return parts.register.subscribe((row) => {
            if (visible(row)) listener({ seq: row.seq, value: summary(row) })
          })
        }
      }
    }
  }
  const read: OperationHandler<typeof sessionsRead> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (!parts) return unavailable
      const row = await find(caller.environment, input.session)
      if (!row) return missing
      const handle = row.backend.catalogueId ?? row.backend.handles.at(-1)
      const entries = handle && row.kind !== 'shell' ? await parts.history(caller.environment, handle, row.kind) : []
      if (!entries.length) return { reason: 'no-history' }
      return {
        ok: true,
        value: {
          entries: entries.slice(-input.limit).map((entry) => shorten(entry, input.length)),
          more: entries.length > input.limit
        }
      }
    }
  }
  return { 'sessions.list': list, 'sessions.get': get, 'sessions.watch': watch, 'sessions.read': read }
}
