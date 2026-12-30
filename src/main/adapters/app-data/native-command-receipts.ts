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

function bySession(entries: readonly NativeEntry[]) {
  return Object.fromEntries(
    entries.flatMap(({ conversation, commandReceipts }) =>
      commandReceipts?.length ? [[conversation.snapshot.sessionId, commandReceipts]] : []
    )
  )
}

export function commandReceiptsFile(data: Pick<AppData, 'read' | 'update'>) {
  let written: string | undefined
  let blocked: 'storage' | 'unsupported-version' | 'corrupt' | undefined
  return {
    restore(entries: readonly NativeEntry[]) {
      const read = data.read(APP_FILES.nativeCommandReceipts)
      // Eine nicht lesbare oder neuere Datei darf ein späterer Autosave nicht überschreiben.
      blocked = undefined
      written = JSON.stringify({})
      if (!read.ok) {
        blocked = read.reason === 'io' ? 'storage' : read.reason
        return
      }
      if (read.value === undefined) return
      const parsed = v.safeParse(file, read.value)
      if (!parsed.success) {
        blocked = typeof read.value.format === 'number' && read.value.format > 1 ? 'unsupported-version' : 'corrupt'
        return
      }
      written = JSON.stringify(parsed.output.sessions)
      for (const entry of entries) {
        const { snapshot, history } = entry.conversation
        const rows = parsed.output.sessions[snapshot.sessionId]
        if (!rows) continue
        // Bei Abbruch zwischen beiden Dateien kann schon ein Beleg ohne Auftrag vorliegen.
        const known = new Map(history.map(({ commandId, submittedAt }) => [commandId, submittedAt]))
        const current = rows.filter((row) => known.get(row.commandId) === row.submittedAt)
        if (current.length) entry.commandReceipts = current
      }
    },
    save(entries: readonly NativeEntry[]): NativeReply<true> {
      const sessions = bySession(entries)
      const next = JSON.stringify(sessions)
      if (next === written) return { value: true }
      if (blocked) return { reason: blocked }
      const failure = writeFailure(data.update(APP_FILES.nativeCommandReceipts, () => ({ format: 1, sessions })))
      if (failure) return { reason: failure === 'io' ? 'storage' : failure }
      written = next
      return { value: true }
    }
  }
}
