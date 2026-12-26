/**
 * Das Session-Register eines Profils. Kennungen von Anbietern sind Suchschlüssel, keine neuen Sessions.
 * Die Datei enthält weder PTY-Ausgabe noch Nachrichten. Nur der letzte Stand einer Runde wird geschrieben.
 */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { sessionIdSchema, type SessionId } from '../../shared/brands'
import { readSessionRecords, type SessionEndReason, type SessionRecord } from '../../shared/sessions/session-record'
import { asObject } from '../../shared/util/as-object'
import type { StoredFile } from '../ports/call-files'
import type { Logger } from '../ports/logger'

type Start = Pick<SessionRecord, 'kind' | 'place' | 'holder'> & {
  handle?: SessionId
  provider: string
  account?: string | undefined
  terminalId?: string | undefined
  title?: string | undefined
  createdAt?: number | undefined
  origin?: SessionRecord['origin'] | undefined
}
type Change = Partial<
  Pick<
    SessionRecord,
    | 'title'
    | 'activity'
    | 'lifecycle'
    | 'reason'
    | 'writer'
    | 'fence'
    | 'observers'
    | 'backend'
    | 'origin'
    | 'place'
    | 'holder'
  >
>
export type SessionRegister = ReturnType<typeof createSessionRegister>
const FORMAT = 1

function afterRestart(record: SessionRecord): SessionRecord {
  const empty = { ...record, observers: [], writer: null }
  if (record.lifecycle === 'ended' || record.lifecycle === 'lost' || record.lifecycle === 'unclear') return empty
  const native =
    record.kind === 'native' && (record.writer || record.activity === 'running' || record.activity === 'needs-you')
  return {
    ...empty,
    activity: 'unknown',
    lifecycle: native || record.backend.terminalId ? 'unclear' : 'unreconciled',
    ...(native && { reason: 'connection-lost' as const })
  }
}

export function createSessionRegister(file: StoredFile, log: Pick<Logger, 'error'>, now = Date.now) {
  const read = file.read()
  const data = read.ok ? read.value : undefined
  const writable = read.ok && (data === undefined || data['format'] === FORMAT)
  const records = new Map<SessionId, SessionRecord>()
  const handles = new Map<SessionId, SessionId>()
  const listeners = new Set<(row: SessionRecord) => void>()
  let seq = 0
  let dirty = false
  let scheduled = false

  function index(row: SessionRecord) {
    records.set(row.id, row)
    for (const handle of row.backend.handles) handles.set(handle, row.id)
    seq = Math.max(seq, row.seq)
  }
  const savedRows = Object.values(asObject(data?.['byEnvironment'])).flatMap(readSessionRecords)
  if (writable)
    for (const row of savedRows) {
      if (records.has(row.id) || row.backend.handles.some((handle) => handles.has(handle))) continue
      index(afterRestart(row))
    }

  function grouped() {
    const groups = new Map<string, SessionRecord[]>()
    for (const row of records.values()) {
      const path = row.place.environment
      const group = groups.get(path) ?? []
      group.push(row)
      groups.set(path, group)
    }
    return Object.fromEntries(groups)
  }
  function flush() {
    scheduled = false
    if (!dirty || !writable) return
    const saved = file.update((current) => {
      const value = asObject(current)
      if (current !== undefined && value['format'] !== FORMAT) return undefined
      return {
        ...value,
        format: FORMAT,
        byEnvironment: grouped()
      }
    })
    if (saved.ok) dirty = false
    else log.error('sessions.register', saved.reason)
  }
  function publish(value: SessionRecord, persist: boolean) {
    const row = { ...value, updatedAt: now(), seq: ++seq }
    index(row)
    if (persist && writable) {
      dirty = true
      if (!scheduled) {
        scheduled = true
        queueMicrotask(flush)
      }
    }
    for (const listener of listeners) listener(row)
    return row
  }
  const get = (id: SessionId) => records.get(handles.get(id) ?? id)
  function change(id: SessionId, patch: Change, persist = true) {
    const before = get(id)
    if (!before) return
    const row = { ...before, ...patch }
    if (Object.keys(patch).every((key) => Object.is(Reflect.get(before, key), Reflect.get(row, key)))) return before
    return publish(row, persist)
  }
  function start(input: Start) {
    const id = input.handle ?? v.parse(sessionIdSchema, randomUUID())
    const found = get(id)
    if (found) return found
    const { provider, account, terminalId, kind, place, holder } = input
    return publish(
      {
        id,
        kind,
        place,
        holder,
        backend: { provider, handles: [id], ...(account && { account }), ...(terminalId && { terminalId }) },
        origin: input.origin ?? {},
        title: input.title ?? '',
        createdAt: input.createdAt ?? now(),
        updatedAt: 0,
        seq: 0,
        lifecycle: 'starting',
        activity: 'unknown',
        source: kind === 'native' ? 'harness' : 'provider-poll',
        fence: 0,
        writer: null,
        observers: []
      },
      true
    )
  }
  function moved(id: SessionId, handle: SessionId) {
    const row = get(id)
    if (!row || get(handle)) return false
    change(id, { backend: { ...row.backend, handles: [...row.backend.handles, handle] } })
    return true
  }
  function finish(id: SessionId, reason: SessionEndReason) {
    return change(id, { lifecycle: 'ended', reason, activity: 'free', writer: null })
  }
  function activity(id: SessionId, value: SessionRecord['activity']) {
    return change(id, { activity: value }, false)
  }
  function subscribe(listener: (row: SessionRecord) => void) {
    listeners.add(listener)
    return { dispose: () => void listeners.delete(listener) }
  }
  return {
    start,
    get,
    moved,
    change,
    finish,
    activity,
    subscribe,
    writable,
    snapshot: () => ({ seq, records: [...records.values()] }),
    name: 'sessions.register',
    shutdown: flush,
    dispose() {
      listeners.clear()
      flush()
    }
  }
}
