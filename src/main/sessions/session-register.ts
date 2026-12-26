/**
 * Das Session-Register eines Profils. Kennungen von Anbietern sind Suchschlüssel, keine neuen Sessions.
 * Die Datei enthält weder PTY-Ausgabe noch Nachrichten. Nur der letzte Stand einer Runde wird geschrieben.
 */
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { sessionIdSchema, type SessionId } from '../../shared/brands'
import { readSessionRecords, type SessionEndReason, type SessionRecord } from '../../shared/sessions/session-record'
import { asObject } from '../../shared/util/as-object'
import type { StoredFile } from '../ports/call-files'
import type { Session } from '../../shared/session'
import { absolutePathSchema, type AbsolutePath } from '../../shared/brands'
import { createStateSource } from '../page/state-source'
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

export function createSessionRegister(
  file: StoredFile & { decorate?(row: SessionRecord): SessionRecord },
  log: Pick<Logger, 'error'>,
  now = Date.now
) {
  const read = file.read()
  const data = read.ok ? read.value : undefined
  const writable = read.ok && (data === undefined || data['format'] === FORMAT)
  const records = new Map<SessionId, SessionRecord>()
  const handles = new Map<SessionId, SessionId>()
  let changes = createStateSource<[row: SessionRecord]>()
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
      index(afterRestart(file.decorate?.(row) ?? row))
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
    const row = { ...(file.decorate?.(value) ?? value), updatedAt: now(), seq: ++seq }
    index(row)
    if (persist && writable) {
      dirty = true
      if (!scheduled) {
        scheduled = true
        queueMicrotask(flush)
      }
    }
    changes.emit(row)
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
    if (found) {
      const refreshed = file.decorate?.(found)
      if (
        refreshed &&
        (JSON.stringify(refreshed.origin) !== JSON.stringify(found.origin) ||
          JSON.stringify(refreshed.backend) !== JSON.stringify(found.backend))
      )
        return publish(refreshed, true)
      return found
    }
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
    return change(id, {
      lifecycle: 'ended',
      reason,
      activity: 'free',
      writer: null,
      ...(get(id)?.observers.length && { observers: [] })
    })
  }
  function activity(id: SessionId, value: SessionRecord['activity']) {
    return change(id, { activity: value }, false)
  }
  /** Bestätigte Backend-Meldung. Fehlende Auskunft überschreibt kein Prozessende. */
  function project(environment: AbsolutePath, row: Session): Session {
    const cwd = v.safeParse(absolutePathSchema, row.cwd)
    if (!cwd.success) return row
    if (!get(row.id)) for (const old of row.replaces ?? []) if (moved(old, row.id)) break
    const kind = row.kind ?? 'terminal'
    const before = start({
      kind,
      provider: row.providerId ?? DEFAULT_PROVIDER_ID,
      account: row.account,
      handle: row.id,
      place: {
        environment,
        cwd: cwd.output,
        ...(row.worktree && { worktree: v.parse(absolutePathSchema, row.worktree) })
      },
      holder: kind === 'native' ? 'core' : 'external',
      title: row.title,
      createdAt: row.lastActivity
    })
    if (before.kind !== kind || before.place.environment !== environment) return row
    // Der Status einer alten Anbieterkennung nach /clear gilt nicht für den Nachfolger.
    if (before.backend.handles.at(-1) !== row.id) return row
    if (before.lifecycle === 'unclear') return { ...row, status: undefined, unclear: true }
    const origin = {
      ...before.origin,
      ...(row.origin && { source: row.origin }),
      ...(row.automatic && { automatic: true }),
      ...(row.startedFrom && { startedFrom: row.startedFrom })
    }
    if (JSON.stringify(origin) !== JSON.stringify(before.origin)) change(row.id, { origin })
    if (row.title !== undefined && row.title !== before.title) change(row.id, { title: row.title })
    if (row.account && row.account !== before.backend.account)
      change(row.id, { backend: { ...before.backend, account: row.account } })
    if (!before.backend.terminalId) {
      if (row.status === 'ended') finish(row.id, 'exited')
      else if (row.status) change(row.id, { lifecycle: 'live', reason: undefined })
      if (row.status !== 'ended') activity(row.id, row.status ?? 'unknown')
    }
    const current = get(row.id)!
    const status =
      current.lifecycle === 'ended' ? 'ended' : current.activity === 'unknown' ? undefined : current.activity
    return { ...row, status, ...(current.title && { title: current.title }) }
  }

  /** Eine direkte PTY oder Shell, auch bei einem Ende vor der Startbestätigung. */
  function terminal(entry: {
    terminalId: string
    environment: AbsolutePath
    cwd: string
    handle?: SessionId
    provider: string
    kind: 'shell' | 'terminal'
    owner: string
  }) {
    const row = start({
      ...entry,
      place: { environment: entry.environment, cwd: v.parse(absolutePathSchema, entry.cwd) },
      holder: 'core'
    })
    change(row.id, {
      holder: 'core',
      backend: { ...row.backend, terminalId: entry.terminalId },
      observers: [entry.owner]
    })
    let ended = false
    return {
      live() {
        if (!ended && get(row.id)?.backend.terminalId === entry.terminalId)
          change(row.id, { lifecycle: 'live', activity: 'running', reason: undefined })
      },
      end(result: 'ended' | 'unknown') {
        ended = true
        if (get(row.id)?.backend.terminalId !== entry.terminalId) return
        if (result === 'ended') finish(row.id, 'exited')
        else change(row.id, { observers: [], lifecycle: 'unclear', activity: 'unknown', reason: 'connection-lost' })
      }
    }
  }
  function background(id: SessionId, environment: string, folder: string, provider: string = DEFAULT_PROVIDER_ID) {
    const root = v.safeParse(absolutePathSchema, environment)
    const cwd = v.safeParse(absolutePathSchema, folder)
    if (!root.success || !cwd.success) return
    start({
      handle: id,
      provider,
      kind: 'terminal',
      place: { environment: root.output, cwd: cwd.output },
      holder: 'external',
      origin: { source: 'app' }
    })
    change(id, { lifecycle: 'live', activity: 'running', reason: undefined })
  }
  function subscribe(listener: (row: SessionRecord) => void) {
    return changes.on(listener)
  }
  return {
    start,
    project,
    terminal,
    background,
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
      changes = createStateSource<[row: SessionRecord]>()
      flush()
    }
  }
}
