import type { SessionCommands } from './commands'
/** Ein Stand für Liste, Einzelabfrage und Strom. Nur der Verlauf fragt das Backend nach Inhalt. */
import type {
  sessionsGet,
  sessionsList,
  sessionsRead,
  sessionsEvaluations,
  sessionsWatch
} from '../../../shared/agent-api/operations/read-sessions'
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import type { HeldCaller } from '../../../shared/agent-api/caller'
import { hasHolder, isOwner } from '../../../shared/agent-api/caller'
import { absolutePathSchema } from '../../../shared/brands'
import { safeParse } from 'valibot'
import type { HistoryEntry, SessionOverviews } from '../../../shared/session'
import type { SessionRecord } from '../../../shared/sessions/session-record'
import type { Disposable } from '../../ports/disposable'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'

export interface SessionReaders {
  onList?(root: AbsolutePath, notify: (list: import('../../../shared/session').SessionList) => void): Disposable
  list?(root: AbsolutePath): Promise<import('../../../shared/session').SessionList>
  overviews?(): Promise<SessionOverviews>
  sees?(caller: HeldCaller, environment: AbsolutePath): boolean
  native?(): import('../../ports/session-turns').SessionTurns
  files?: Pick<import('../../ports/environment-files').EnvironmentFiles, 'dataFolder' | 'readText'>
  lookup?(root: AbsolutePath, id: SessionId): Promise<SessionRecord | undefined>
  hidden?(): Promise<ReadonlySet<SessionId>>
  commands?: SessionCommands
  register: {
    writable?: boolean
    evaluations?(row: SessionRecord): import('../../../shared/harness/evaluation').Evaluation[] | undefined
    get(id: SessionId): SessionRecord | undefined
    snapshot(): { seq: number; records: SessionRecord[] }
    subscribe(listener: (row: SessionRecord) => void): Disposable
  }
  refresh(environment: AbsolutePath): Promise<void>
  history(environment: AbsolutePath, id: SessionId, kind: SessionRecord['kind']): Promise<readonly HistoryEntry[]>
}

function visible(row: SessionRecord, hidden?: ReadonlySet<SessionId>) {
  // Ein Einzelturn belegt einen Lauf im Register, hat aber kein Gespräch zum Öffnen.
  if (row.origin.singleTurn) return false
  return row.kind !== 'terminal' || !row.backend.handles.some((handle) => hidden?.has(handle))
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

/** Der Verlauf aus dem Backend der Session; eine Shell hat keinen. */
async function historyOf(parts: SessionReaders, environment: AbsolutePath, row: SessionRecord) {
  const handle = row.backend.catalogueId ?? row.backend.handles.at(-1)
  return handle && row.kind !== 'shell' ? parts.history(environment, handle, row.kind) : []
}

/** Das ganze Gespräch einer nativen Session, wie nur das Fenster es liest. */
function conversationOf(parts: SessionReaders, environment: AbsolutePath, session: SessionId) {
  const native = parts.native?.().find(environment, session)
  if (!native || 'reason' in native) return missing
  return { ok: true as const, value: { entries: [], more: false, conversation: native.value.entry.conversation } }
}

export function sessionHandlers(parts?: SessionReaders) {
  async function find(environment: AbsolutePath, id: SessionId) {
    if (parts?.lookup) return parts.lookup(environment, id)
    await parts?.refresh(environment)
    const row = parts?.register.get(id)
    return row?.place.environment === environment ? row : undefined
  }
  const windowList: OperationHandler<typeof sessionsList>['run'] = async ({ caller, input }) => {
    if (!parts) return unavailable
    const root = caller.environment
    if (input.kind === 'native') {
      const native = parts.native?.()
      if (!native) return unavailable
      if (input.overviews) return { ok: true, value: { sessions: [], overview: native.overview.list(root) } }
      const snapshots = native.list(root)
      return 'reason' in snapshots ? unavailable : { ok: true, value: { sessions: [], snapshots: snapshots.value } }
    }
    if (!parts.list) return unavailable
    return { ok: true, value: { sessions: [], list: await parts.list(root) } }
  }
  const list: OperationHandler<typeof sessionsList> = {
    scope: callerScope,
    async run(request) {
      const { caller, input } = request
      if (!parts) return unavailable
      // Nur das Fenster braucht Revision, lokale Pfade und den Zustand der nativen Ansicht.
      if (input.details && isOwner(caller)) return windowList(request)
      await parts.refresh(caller.environment)
      const all = input.overviews ? await parts.overviews?.() : undefined
      const overviews =
        all &&
        Object.entries(all).flatMap(([folder, summary]) => {
          const path = safeParse(absolutePathSchema, folder)
          if (!path.success) return []
          if (!isOwner(caller) && (!hasHolder(caller) || !parts.sees?.(caller, path.output))) return []
          return [{ folder, count: summary.count, ...(summary.status && { status: summary.status }) }]
        })
      const hidden = await parts.hidden?.()
      const rows = parts.register
        .snapshot()
        .records.filter(
          (row) =>
            row.place.environment === caller.environment &&
            visible(row, hidden) &&
            (input.cursor === undefined || row.id > input.cursor) &&
            (input.kind === undefined || row.kind === input.kind) &&
            (input.provider === undefined || row.backend.provider === input.provider) &&
            (input.origin === undefined || row.origin.source === input.origin)
        )
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      const sessions = rows.slice(0, input.limit).map(summary)
      return {
        ok: true,
        value: {
          sessions,
          ...(overviews && { overviews }),
          ...(rows.length > input.limit && { cursor: sessions.at(-1)?.id })
        }
      }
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
    async open({ caller, input }) {
      if (!parts) return unavailable
      if (input.details && isOwner(caller)) {
        const root = caller.environment
        if (input.native) {
          const native = parts.native?.()
          if (!native) return unavailable
          return {
            snapshot() {
              const value = native.overview.list(root)
              return { seq: value.revision, value }
            },
            subscribe(listener) {
              return native.overview.follow(root, (value) => listener({ seq: value.revision, value }))
            }
          }
        }
        const { list, onList } = parts
        if (!list || !onList) return unavailable
        return {
          async snapshot() {
            const value = await list(root)
            return { seq: value.revision, value }
          },
          subscribe(listener) {
            return onList(root, (value) => listener({ seq: value.revision, value }))
          }
        }
      }
      await parts.refresh(caller.environment)
      const local = (row: SessionRecord) => row.place.environment === caller.environment
      return {
        async snapshot() {
          const hidden = await parts.hidden?.()
          const { seq, records } = parts.register.snapshot()
          return { seq, value: records.filter((row) => local(row) && visible(row, hidden)).map(summary) }
        },
        subscribe(listener, fail) {
          let closed = false
          let pending = Promise.resolve()
          const subscription = parts.register.subscribe((row) => {
            if (!local(row)) return
            // Auch nach einer Änderung der ausgeblendeten Kennungen bleibt die Reihenfolge der Revisionen erhalten.
            pending = pending
              .then(async () => {
                if (closed) return
                const hidden = row.kind === 'terminal' ? await parts.hidden?.() : undefined
                if (!closed && visible(row, hidden)) listener({ seq: row.seq, value: summary(row) })
              })
              .catch(() => {
                if (!closed) fail?.()
              })
          })
          return {
            dispose() {
              closed = true
              subscription.dispose()
            }
          }
        }
      }
    }
  }
  const read: OperationHandler<typeof sessionsRead> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (!parts) return unavailable
      if (input.snapshot) return isOwner(caller) ? conversationOf(parts, caller.environment, input.session) : missing
      const row = await find(caller.environment, input.session)
      if (!row) return missing
      const entries = await historyOf(parts, caller.environment, row)
      if (!entries.length) return { reason: 'no-history' }
      return {
        ok: true,
        value: {
          ...(input.details && isOwner(caller) && { history: [...entries] }),
          entries: entries.slice(-input.limit).map((entry) => shorten(entry, input.length)),
          more: entries.length > input.limit
        }
      }
    }
  }
  const evaluations: OperationHandler<typeof sessionsEvaluations> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (!parts?.register.evaluations || parts.register.writable === false) return unavailable
      const row = parts.register.get(input.session)
      if (!row || row.place.environment !== caller.environment) return missing
      const runs = parts.register.evaluations(row)
      if (!runs) return unavailable
      return { ok: true, value: { runs: runs.slice(-input.limit), more: runs.length > input.limit } }
    }
  }
  return {
    'sessions.evaluations': evaluations,
    'sessions.list': list,
    'sessions.get': get,
    'sessions.watch': watch,
    'sessions.read': read
  }
}
