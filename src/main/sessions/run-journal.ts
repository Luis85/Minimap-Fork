/** Der offene Umschlag des Registers erhält das Journal neben den streng geprüften Zeilen.
 * Vorversionen erhalten unbekannte Schlüssel. Die Bereinigung folgt der Session und ihrem Ordner. */
import * as v from 'valibot'
import type { SessionId } from '../../shared/brands'
import { evaluation, type Evaluation } from '../../shared/harness/evaluation'
export type { Evaluation } from '../../shared/harness/evaluation'
import type { SessionRecord } from '../../shared/sessions/session-record'
import { asObject, isRecord } from '../../shared/util/as-object'
import { logLimit } from '../../shared/harness/turns'

function history(value: unknown): Evaluation[] {
  return Array.isArray(value) ? value.slice(-logLimit).filter((row) => v.is(evaluation, row)) : []
}

function append(rows: Evaluation[], item: Evaluation) {
  if (!rows.some((row) => row.runId === item.runId)) rows.push(item)
  if (rows.length > logLimit) rows.shift()
}

export function runJournal(schedule: () => void) {
  const forgotten = new Set<SessionId>()
  function forget(id: SessionId) {
    forgotten.add(id)
    pending.delete(id)
    schedule()
  }
  const pending = new Map<SessionId, Evaluation[]>()
  function note(id: SessionId, item: Evaluation) {
    if (forgotten.has(id) || !v.is(evaluation, item)) return false
    const entries = pending.get(id) ?? []
    append(entries, item)
    pending.set(id, entries)
    schedule()
    return true
  }
  function rows(
    saved: unknown,
    row: SessionRecord,
    recover = true,
    recovered?: (row: SessionRecord, result: Evaluation) => void
  ) {
    if (forgotten.has(row.id)) return []
    const entries = history(asObject(saved)[row.id])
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
  /** Nur die angefragte Umgebung und Session prüfen. Eine fremde defekte Liste sperrt keine anderen Sessions. */
  function read(saved: unknown, row: SessionRecord, recover: boolean) {
    if (saved !== undefined && !isRecord(saved)) return
    const group = asObject(saved)[row.place.environment]
    if (group !== undefined && !isRecord(group)) return
    const items = asObject(group)[row.id]
    if (items !== undefined && !v.is(v.array(evaluation), items)) return
    return rows(group, row, recover)
  }
  function merge(
    saved: unknown,
    groups: Record<string, SessionRecord[]>,
    recovered?: (row: SessionRecord, result: Evaluation) => void
  ) {
    const previous = asObject(saved)
    const result = new Map<string, Record<string, Evaluation[]>>()
    for (const [root, records] of Object.entries(groups)) {
      const entries = new Map<string, Evaluation[]>()
      for (const row of records) {
        const items = rows(previous[root], row, true, recovered)
        if (items.length) entries.set(row.id, items)
      }
      if (entries.size) result.set(root, Object.fromEntries(entries))
    }
    return Object.fromEntries(result)
  }
  function clear() {
    pending.clear()
    forgotten.clear()
  }
  return { read, note, merge, forget, clear, dirty: () => pending.size > 0 || forgotten.size > 0 }
}
