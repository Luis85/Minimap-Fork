/**
 * Welches Gerät „Alles erlauben“ an einem Chat eingeschaltet hat (remote-control/368), in einer eigenen Datei: Das strenge
 * Schema älterer Fassungen hielte wegen des fremden Felds alle Chats für kaputt (wie `native-owner-options.ts`). Fehlt
 * eine Angabe oder ist die Datei unlesbar, gilt die Erlaubnis als am Rechner gegeben.
 */
import * as v from 'valibot'
import { identifier } from '../../../shared/sessions/native-values'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry } from '../../ports/native-history'
import { writeFailure } from '../../ports/stored-content'

const file = v.strictObject({ format: v.literal(1), sessions: v.record(v.string(), identifier) })

export function allowedByFile(data: Pick<AppData, 'read' | 'update'>) {
  let written: string | undefined
  return {
    restore(entries: readonly NativeEntry[]): void {
      const read = data.read(APP_FILES.nativeAllowedBy)
      if (read.ok && read.value === undefined) written = JSON.stringify({})
      const parsed = v.safeParse(file, read.ok ? read.value : undefined)
      if (!parsed.success) return
      written = JSON.stringify(parsed.output.sessions)
      for (const entry of entries) {
        const device = parsed.output.sessions[entry.conversation.snapshot.sessionId]
        if (entry.allowsAll && device) entry.allowedBy = device
      }
    },
    /** Schreibt nur, wenn sich eine Angabe geändert hat. */
    save(entries: readonly NativeEntry[]): NativeReply<true> {
      const sessions = Object.fromEntries(
        entries.flatMap(({ allowsAll, allowedBy, conversation }) =>
          allowsAll && allowedBy ? [[conversation.snapshot.sessionId, allowedBy]] : []
        )
      )
      const next = JSON.stringify(sessions)
      if (next === written) return { value: true }
      const failure = writeFailure(data.update(APP_FILES.nativeAllowedBy, () => ({ format: 1, sessions })))
      if (failure) return { reason: failure === 'io' ? 'storage' : failure }
      written = next
      return { value: true }
    }
  }
}
