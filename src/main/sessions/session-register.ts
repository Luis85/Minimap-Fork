/**
 * Das Session-Register eines Profils. Kennungen von Anbietern sind Suchschlüssel, keine neuen Sessions.
 * Die Datei enthält weder PTY-Ausgabe noch Nachrichten. Nur der letzte Stand einer Runde wird geschrieben.
 */
import type { HarnessRules } from './harness-interceptors'
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import { afterRestart, endedOrigin, excessSessions, retentionFloor, savedFence } from './session-retention'
import { publishEvaluation } from './session-events'
import type { EventSink } from '../ports/event-sink'
import { evaluation, type Evaluation } from '../../shared/harness/evaluation'
import { runJournal } from './run-journal'
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { sessionIdSchema, type SessionId } from '../../shared/brands'
import { readSessionRecords, type SessionEndReason, type SessionRecord } from '../../shared/sessions/session-record'
import { asObject } from '../../shared/util/as-object'
import { recordedState, runningElsewhere, turnOwners } from './session-owners'
import type { SessionFile } from '../ports/session-file'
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

export function createSessionRegister(
  file: SessionFile,
  log: Pick<Logger, 'error'>,
  now = Date.now,
  events?: EventSink,
  rules?: (root: AbsolutePath) => HarnessRules
) {
  const journal = runJournal(schedule)
  const read = file.read()
  const data = read.ok ? read.value : undefined
  const writable = read.ok && (data === undefined || data['format'] === FORMAT)
  const records = new Map<SessionId, SessionRecord>()
  const handles = new Map<SessionId, SessionId>()
  let changes = createStateSource<[row: SessionRecord]>()
  const pendingWriters = new Map<SessionId, NonNullable<SessionRecord['writer']>>()
  function markWriter(id: SessionId, patch: Pick<SessionRecord, 'writer' | 'fence'>) {
    const row = get(id)
    // Nur die Freigabe des betroffenen Schreibers bestätigt das Ende, nie das Einlesen der Liste.
    if (row?.kind === 'native' && row.lifecycle === 'unclear' && !patch.writer && row.writer?.fence === patch.fence)
      finish(id, 'closed')
    else if (row) change(id, patch)
    else if (patch.writer) pendingWriters.set(id, patch.writer)
    else pendingWriters.delete(id)
  }
  let fenceFloor = savedFence(data?.['fenceFloor'])
  let seq = 0
  const dirty = new Set<SessionId>()
  const stored = new Set<SessionId>()
  let scheduled = false

  function index(row: SessionRecord) {
    records.set(row.id, row)
    for (const handle of row.backend.handles) handles.set(handle, row.id)
    seq = Math.max(seq, row.seq)
  }
  const interrupted = new Map<SessionId, number>()
  const savedRows = Object.values(asObject(data?.['byEnvironment'])).flatMap(readSessionRecords)
  function restore(row: SessionRecord) {
    if (records.has(row.id) || row.backend.handles.some((handle) => handles.has(handle))) return
    stored.add(row.id)
    if (runningElsewhere(data?.['turnOwners'], row, file.turnProcess)) return index(row)
    if (row.origin.singleTurn && row.lifecycle !== 'ended') interrupted.set(row.id, row.seq)
    index(afterRestart(file.decorate?.(row) ?? row))
  }
  if (writable) savedRows.forEach(restore)

  function evict(row: SessionRecord) {
    fenceFloor = Math.max(fenceFloor, row.fence)
    stored.delete(row.id)
    records.delete(row.id)
    for (const handle of row.backend.handles) handles.delete(handle)
  }
  let compact = interrupted.size > 0
  for (const row of excessSessions(records.values())) {
    evict(row)
    compact = true
  }
  let oldest = retentionFloor(records.values())
  if (compact) schedule()

  // Auch schon aus dem Speicher verdrängte Einzelturns abschließen, ohne einen neueren Stand zu ersetzen.
  function recover(row: SessionRecord) {
    return row.origin.singleTurn && interrupted.get(row.id) === row.seq ? afterRestart(row) : row
  }

  /** Nur eigene Änderungen unter der Profilsperre eintragen. Entfernte Ordner bleiben entfernt. */
  function grouped(previous: unknown) {
    const groups = new Map<string, Map<SessionId, SessionRecord>>()
    for (const [path, items] of Object.entries(asObject(previous))) {
      groups.set(path, new Map(readSessionRecords(items).map((row) => [row.id, recover(row)])))
    }
    for (const id of dirty) {
      const row = records.get(id)!
      const path = row.place.environment
      const group = groups.get(path) ?? new Map<SessionId, SessionRecord>()
      const existing = group.get(id)
      if (!existing && stored.has(id)) continue
      group.set(id, recordedState(existing, row))
      groups.set(path, group)
    }
    const removed = excessSessions([...groups.values()].flatMap((items) => [...items.values()]))
    for (const row of removed) groups.get(row.place.environment)?.delete(row.id)
    const byEnvironment = Object.fromEntries(
      [...groups].filter(([, items]) => items.size).map(([path, items]) => [path, [...items.values()]])
    )
    return { byEnvironment, removed }
  }
  function schedule() {
    if (scheduled || !writable) return
    scheduled = true
    queueMicrotask(flush)
  }
  function flush() {
    scheduled = false
    if ((!dirty.size && !compact && !journal.dirty()) || !writable) return
    const recovered = new Map<SessionRecord, Evaluation>()
    let removed: SessionRecord[] = []
    const saved = file.update((current) => {
      const value = asObject(current)
      if (current !== undefined && value['format'] !== FORMAT) return undefined
      const next = grouped(value['byEnvironment'])
      removed = next.removed
      const floor = Math.max(fenceFloor, savedFence(value['fenceFloor']))
      return {
        ...value,
        format: FORMAT,
        fenceFloor: removed.reduce((max, row) => Math.max(max, row.fence), floor),
        runJournal:
          compact || removed.length || journal.dirty()
            ? journal.merge(value['runJournal'], next.byEnvironment, (row, result) => recovered.set(row, result))
            : (value['runJournal'] ?? {}),
        turnOwners: turnOwners(
          value['turnOwners'],
          next.byEnvironment,
          (row) => dirty.has(row.id) && !stored.has(row.id),
          file.turnProcess
        ),
        byEnvironment: next.byEnvironment
      }
    })
    if (saved.ok) committed(removed, recovered)
    else log.error('sessions.register', saved.reason)
  }
  function committed(removed: SessionRecord[], recovered: Map<SessionRecord, Evaluation>) {
    for (const id of dirty) stored.add(id)
    journal.clear()
    dirty.clear()
    interrupted.clear()
    compact = false
    for (const row of removed) {
      const local = records.get(row.id)
      if (local?.lifecycle === 'ended' && !local.writer && !local.observers.length) evict(local)
    }
    oldest = retentionFloor(records.values())
    if (events) for (const [row, result] of recovered) publishEvaluation(events, row, result)
  }
  function publish(value: SessionRecord, persist: boolean) {
    const row = { ...(file.decorate?.(value) ?? value), updatedAt: now(), seq: ++seq }
    index(row)
    if (persist && writable) {
      dirty.add(row.id)
      schedule()
    }
    changes.emit(row)
    return row
  }
  const get = (id: SessionId) => records.get(handles.get(id) ?? id)
  function change(id: SessionId, patch: Change, persist = true) {
    const before = get(id)
    if (!before) return
    const row = { ...before, ...patch }
    if (row.lifecycle === 'ended') row.origin = endedOrigin(row)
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
    const writer = pendingWriters.get(id) ?? null
    pendingWriters.delete(id)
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
        fence: writer?.fence ?? 0,
        writer,
        observers: []
      },
      true
    )
  }
  function moved(id: SessionId, handle: SessionId) {
    const row = get(id)
    if (!row || get(handle)) return false
    change(id, { backend: { ...row.backend, catalogueId: undefined, handles: [...row.backend.handles, handle] } })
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
  function linkPredecessor(row: Session) {
    if (get(row.id)) return
    for (const old of row.replaces ?? []) if (moved(old, row.id)) return
  }
  /** Eine Meldung des Anbieters kann veraltet sein, etwa nach einem Wechsel der Kennung. */
  function project(environment: AbsolutePath, row: Session): Session {
    const cwd = v.safeParse(absolutePathSchema, row.cwd)
    if (!cwd.success) return row
    linkPredecessor(row)
    // Alte Verläufe bleiben beim Anbieter lesbar. Eine Liste allein soll sie nicht erneut anmelden.
    if (row.status === 'ended' && row.lastActivity <= oldest && !get(row.id) && !pendingWriters.has(row.id)) return row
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
    return reconcile(before, environment, kind, row)
  }
  function reconcile(
    before: SessionRecord,
    environment: AbsolutePath,
    kind: SessionRecord['kind'],
    row: Session
  ): Session {
    if (before.kind !== kind || before.place.environment !== environment) return row
    // Der Status einer alten Anbieterkennung nach /clear gilt nicht für den Nachfolger.
    if (before.backend.handles.at(-1) !== row.id && before.backend.catalogueId !== row.id) return row
    if (before.lifecycle === 'unclear') {
      if (kind === 'terminal' && row.status === 'ended') {
        finish(row.id, 'exited')
        return row
      } else return { ...row, status: undefined, unclear: true }
    }
    updateMetadata(before, row)
    return projectStatus(get(row.id)!, row)
  }
  function updateMetadata(before: SessionRecord, row: Session) {
    const origin = {
      ...before.origin,
      ...(row.origin && { source: row.origin }),
      ...(row.automatic && { automatic: true }),
      ...(row.startedFrom && { startedFrom: row.startedFrom })
    }
    if (JSON.stringify(origin) !== JSON.stringify(before.origin)) change(row.id, { origin })
    if (row.title !== undefined && row.title !== before.title) change(row.id, { title: row.title })
    const provider = row.providerId ?? before.backend.provider
    const account = row.account ?? before.backend.account
    if (provider !== before.backend.provider || account !== before.backend.account)
      change(row.id, { backend: { ...before.backend, provider, ...(account && { account }) } })
  }
  function projectStatus(before: SessionRecord, row: Session): Session {
    if (before.kind === 'native' && before.lifecycle === 'ended' && !row.status) return { ...row, status: 'ended' }
    if (before.backend.terminalId && before.lifecycle !== 'ended') {
      if (row.status && row.status !== 'ended') activity(row.id, row.status)
      return row
    }
    updateLifecycle(before, row)
    const current = get(row.id)!
    const status =
      current.lifecycle === 'ended' ? 'ended' : current.activity === 'unknown' ? undefined : current.activity
    return { ...row, status, ...(current.title && { title: current.title }) }
  }
  function updateLifecycle(before: SessionRecord, row: Session) {
    if (before.backend.terminalId && row.status && row.status !== 'ended') {
      const { terminalId: _old, ...backend } = before.backend
      change(row.id, { backend, holder: 'external' })
    }
    if (row.status === 'ended') finish(row.id, 'exited')
    else if (row.status) change(row.id, { lifecycle: 'live', reason: undefined })
    else if (before.lifecycle === 'ended') change(row.id, { lifecycle: 'unreconciled', reason: undefined })
    if (row.status !== 'ended') activity(row.id, row.status ?? 'unknown')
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
  function evaluations(row: SessionRecord, recover = true) {
    const saved = file.read()
    if (!saved.ok || (saved.value !== undefined && saved.value['format'] !== FORMAT)) return undefined
    const previous = saved.value?.['runJournal']
    return journal.rows(asObject(previous)[row.place.environment], row, recover)
  }
  function evaluate(id: SessionId, item: Evaluation) {
    const row = get(id)
    if (!row || !v.is(evaluation, item) || evaluations(row, false)?.some((entry) => entry.runId === item.runId)) return
    if (journal.note(row.id, item) && events) publishEvaluation(events, row, item)
  }
  function subscribe(listener: (row: SessionRecord) => void) {
    return changes.on(listener)
  }
  return {
    start,
    rules,
    evaluate,
    evaluations,
    forgetRuns: journal.forget,
    markWriter,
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
    fenceFloor: () => fenceFloor,
    snapshot: () => ({ seq, records: [...records.values()] }),
    name: 'sessions.register',
    shutdown: flush,
    dispose() {
      changes = createStateSource<[row: SessionRecord]>()
      flush()
    }
  }
}
