/** E368: Der Schlüssel im Journal ist die Laufkennung. Nur bei einem Gespräch steht die
 * Session zusätzlich im Profil. In die Auswertung und das Ereignis gelangt dieses Feld nicht. */
import * as v from 'valibot'
import type { SessionId } from '../../shared/brands'
import { evaluation, type Evaluation } from '../../shared/harness/evaluation'
export type { Evaluation } from '../../shared/harness/evaluation'
import type { SessionRecord } from '../../shared/sessions/session-record'
import { asObject, isRecord } from '../../shared/util/as-object'
import { logLimit } from '../../shared/harness/turns'

type StoredRun = Evaluation & { sessionId?: SessionId }

function append(rows: Evaluation[], item: Evaluation) {
  if (rows.some((row) => row.runId === item.runId)) return false
  rows.push(item)
  if (rows.length > logLimit) rows.shift()
  return true
}

function matches(row: SessionRecord, value: unknown, key?: string): value is Evaluation {
  return (
    v.is(evaluation, value) &&
    (key === undefined || key === value.runId) &&
    (!row.origin.singleTurn || value.runId === row.id)
  )
}

/** Eine Umgebung einmal durchgehen. Unbekannte Sessions und fremde Fehler bleiben außen vor.
 * Die frühere Form mit einer Liste je Session wird beim nächsten Schreiben umgestellt. */
function history(group: unknown, records: SessionRecord[]) {
  const known = new Map<string, SessionRecord>(records.map((row) => [row.id, row]))
  const runs = new Map<SessionId, Evaluation[]>()
  const broken = new Set<SessionId>()
  function add(row: SessionRecord, value: unknown, key?: string) {
    if (!matches(row, value, key)) {
      broken.add(row.id)
      return
    }
    const items = runs.get(row.id) ?? []
    append(items, value)
    runs.set(row.id, items)
  }
  for (const [key, value] of Object.entries(asObject(group))) {
    if (Array.isArray(value)) {
      const row = known.get(key)
      if (row) for (const item of value) add(row, item)
      continue
    }
    const record = asObject(value)
    const id = record['sessionId']
    const row = known.get(typeof id === 'string' ? id : key)
    if (!row) continue
    const { sessionId, ...item } = record
    if (sessionId !== (row.origin.singleTurn ? undefined : row.id)) broken.add(row.id)
    else add(row, item, key)
  }
  return { runs, broken }
}

export function runJournal(schedule: () => void) {
  const forgotten = new Set<SessionId>()
  const pending = new Map<SessionId, Evaluation[]>()
  let removed = false
  function forget(id: SessionId) {
    forgotten.add(id)
    pending.delete(id)
    removed = true
    schedule()
  }
  function note(row: SessionRecord, item: Evaluation) {
    if (forgotten.has(row.id) || (row.origin.singleTurn && row.id !== item.runId)) return false
    const entries = pending.get(row.id) ?? []
    if (!append(entries, item)) return false
    pending.set(row.id, entries)
    schedule()
    return true
  }
  function rows(
    saved: Map<SessionId, Evaluation[]>,
    row: SessionRecord,
    recover = true,
    recovered?: (row: SessionRecord, result: Evaluation) => void
  ) {
    if (forgotten.has(row.id)) return []
    const entries = saved.get(row.id) ?? []
    for (const item of pending.get(row.id) ?? []) append(entries, item)
    if (
      recover &&
      !entries.length &&
      row.origin.singleTurn &&
      row.reason === 'connection-lost' &&
      v.is(evaluation.entries.runId, row.id)
    ) {
      const result: Evaluation = {
        runId: row.id,
        result: 'unknown',
        durationMs: null,
        inputTokens: null,
        outputTokens: null,
        costUSD: null,
        interventions: [],
        limits: []
      }
      entries.push(result)
      recovered?.(row, result)
    }
    return entries
  }
  function read(saved: unknown, row: SessionRecord, recover: boolean) {
    if (saved !== undefined && !isRecord(saved)) return
    const group = asObject(saved)[row.place.environment]
    if (group !== undefined && !isRecord(group)) return
    const { runs, broken } = history(group, [row])
    if (broken.has(row.id)) return
    return rows(runs, row, recover)
  }
  function merge(
    saved: unknown,
    groups: Record<string, SessionRecord[]>,
    recovered?: (row: SessionRecord, result: Evaluation) => void
  ) {
    const previous = asObject(saved)
    const result = new Map<string, Record<string, StoredRun>>()
    for (const [root, records] of Object.entries(groups)) {
      const { runs } = history(previous[root], records)
      const entries = new Map<string, StoredRun>()
      for (const row of records) {
        for (const item of rows(runs, row, true, recovered)) {
          if (!entries.has(item.runId))
            entries.set(item.runId, row.origin.singleTurn ? item : { ...item, sessionId: row.id })
        }
      }
      if (entries.size) result.set(root, Object.fromEntries(entries))
    }
    return Object.fromEntries(result)
  }
  function clear() {
    pending.clear()
    // Späte Ergebnisse dürfen den gelöschten Verlauf auch nach dem Speichern nicht zurückbringen.
    removed = false
  }
  return { read, note, merge, forget, clear, dirty: () => pending.size > 0 || removed }
}
