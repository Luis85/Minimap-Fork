/** Der offene Umschlag des Registers erhält das Journal neben den streng geprüften Zeilen.
 * Vorversionen erhalten unbekannte Schlüssel. Die Bereinigung folgt der Session und ihrem Ordner. */
import * as v from 'valibot'
import type { SessionId } from '../../shared/brands'
import { sequence } from '../../shared/sessions/native-values'
import type { SessionRecord } from '../../shared/sessions/session-record'
import { asObject } from '../../shared/util/as-object'
import { logLimit } from '../../shared/harness/turns'

const evaluation = v.strictObject({
  runId: v.pipe(v.string(), v.uuid()),
  result: v.picklist(['completed', 'interrupted', 'failed', 'unknown']),
  durationMs: v.nullable(sequence),
  inputTokens: v.nullable(sequence),
  outputTokens: v.nullable(sequence),
  costUSD: v.nullable(v.pipe(v.number(), v.finite(), v.minValue(0))),
  interventions: v.array(v.picklist(['steered', 'resolved'])),
  limits: v.array(v.picklist(['steps', 'time', 'cost']))
})
export type Evaluation = v.InferOutput<typeof evaluation>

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
    if (forgotten.has(id) || !v.is(evaluation, item)) return
    const entries = pending.get(id) ?? []
    append(entries, item)
    pending.set(id, entries)
    schedule()
  }
  function rows(saved: unknown, row: SessionRecord) {
    if (forgotten.has(row.id)) return []
    const entries = history(asObject(saved)[row.id])
    for (const item of pending.get(row.id) ?? []) append(entries, item)
    if (
      !entries.length &&
      row.origin.singleTurn &&
      row.reason === 'connection-lost' &&
      v.is(evaluation.entries.runId, row.id)
    )
      entries.push({
        runId: row.id,
        result: 'unknown',
        durationMs: null,
        inputTokens: null,
        outputTokens: null,
        costUSD: null,
        interventions: [],
        limits: []
      })
    return entries
  }
  function merge(saved: unknown, groups: Record<string, SessionRecord[]>) {
    const previous = asObject(saved)
    const result = new Map<string, Record<string, Evaluation[]>>()
    for (const [root, records] of Object.entries(groups)) {
      const entries = new Map<string, Evaluation[]>()
      for (const row of records) {
        const items = rows(previous[root], row)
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
  return { note, merge, forget, clear, dirty: () => pending.size > 0 || forgotten.size > 0 }
}
