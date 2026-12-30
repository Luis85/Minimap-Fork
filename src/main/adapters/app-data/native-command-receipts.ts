/** Startbelege bleiben neben dem Verlauf. Sein strenges Dateiformat muss auch die ältere App lesen können. */
import * as v from 'valibot'
import { identifier } from '../../../shared/sessions/native-values'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry } from '../../ports/native-history'
import { writeFailure } from '../../ports/stored-content'

const receipt = v.strictObject({
  commandId: identifier,
  submittedAt: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  digest: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
})
const file = v.strictObject({ format: v.literal(1), sessions: v.record(v.string(), v.array(receipt)) })

type Receipts = v.InferOutput<typeof file>['sessions']
type Result = NativeReply<true>

function bySession(entries: readonly NativeEntry[]): Receipts {
  return Object.fromEntries(
    entries.flatMap(({ conversation, commandReceipts }) =>
      commandReceipts?.length ? [[conversation.snapshot.sessionId, [...commandReceipts]] as const] : []
    )
  )
}

/** Solange der alte Verlauf noch gilt, braucht er auch noch seine Belege. */
function includePrevious(before: Receipts, next: Receipts): Receipts {
  const saved = { ...next }
  for (const [id, rows] of Object.entries(before)) {
    const current = next[id] ?? []
    const known = new Map(current.map(({ commandId, submittedAt }) => [commandId, submittedAt]))
    const old = rows.filter((row) => known.get(row.commandId) !== row.submittedAt)
    if (old.length) saved[id] = [...current, ...old]
  }
  return saved
}

function open(data: Pick<AppData, 'read'>): NativeReply<Receipts> {
  const read = data.read(APP_FILES.nativeCommandReceipts)
  if (!read.ok) return { reason: read.reason === 'io' ? 'storage' : read.reason }
  if (read.value === undefined) return { value: {} }
  const parsed = v.safeParse(file, read.value)
  if (parsed.success) return { value: parsed.output.sessions }
  const newer = typeof read.value['format'] === 'number' && read.value['format'] > 1
  return { reason: newer ? 'unsupported-version' : 'corrupt' }
}

export function commandReceiptsFile(data: Pick<AppData, 'read' | 'update'>) {
  let stored: ReturnType<typeof open> | undefined
  function save(sessions: Receipts): Result {
    const failure = writeFailure(data.update(APP_FILES.nativeCommandReceipts, () => ({ format: 1, sessions })))
    if (failure) return { reason: failure === 'io' ? 'storage' : failure }
    stored = { value: sessions }
    return { value: true }
  }
  return {
    restore(entries: readonly NativeEntry[]) {
      stored = open(data)
      if ('reason' in stored) return
      for (const entry of entries) {
        const { snapshot, history } = entry.conversation
        const rows = stored.value[snapshot.sessionId]
        if (!rows) continue
        // Bei Abbruch zwischen beiden Dateien kann schon ein Beleg ohne Auftrag vorliegen.
        const known = new Map(history.map(({ commandId, submittedAt }) => [commandId, submittedAt]))
        const current = rows.filter((row) => known.get(row.commandId) === row.submittedAt)
        if (current.length) entry.commandReceipts = current
      }
    },
    replace(entries: readonly NativeEntry[], journal: () => Result): Result {
      stored ??= open(data)
      const next = bySession(entries)
      if ('reason' in stored) return Object.keys(next).length ? { reason: stored.reason } : journal()
      const before = JSON.stringify(stored.value)
      const target = JSON.stringify(next)
      if (before === target) return journal()
      const both = includePrevious(stored.value, next)
      const interim = JSON.stringify(both)
      if (before !== interim) {
        const secured = save(both)
        if ('reason' in secured) return secured
      }
      const result = journal()
      // Der Verlauf gilt bereits. Bei einem Fehler bleiben nur unbenutzte Belege.
      // Die nächste Sicherung räumt sie auf, auch nach erneutem Öffnen.
      if ('value' in result && interim !== target) save(next)
      return result
    }
  }
}
