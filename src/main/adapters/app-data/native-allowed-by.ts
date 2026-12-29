/**
 * Welches Gerät „Alles erlauben“ an einem Chat eingeschaltet hat (remote-control/368), im alten Bestand in einer eigenen
 * Datei; seit dem Umzug (375) steht es am Chat. Das strenge Schema älterer Fassungen hielte wegen des fremden Felds alle
 * Chats für kaputt (wie `native-owner-options.ts`). Fehlt eine Angabe, gilt die Erlaubnis als am Rechner gegeben. Ist die Datei
 * unlesbar, gilt keine: Sonst nähme niemand sie an dem Gerät zurück, das sie gab.
 */
import * as v from 'valibot'
import { identifier } from '../../../shared/sessions/native-values'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { NativeEntry } from '../../ports/native-history'

const file = v.strictObject({ format: v.literal(1), sessions: v.record(v.string(), identifier) })

/** Trägt das Gerät aus dem alten Bestand in die gelesenen Einträge ein; ist es nicht zu erfahren, fragt der Chat wieder. */
export function restoreAllowedBy(data: Pick<AppData, 'read'>, entries: readonly NativeEntry[]): void {
  const read = data.read(APP_FILES.nativeAllowedBy)
  if (read.ok && read.value === undefined) return
  const parsed = v.safeParse(file, read.ok ? read.value : undefined)
  if (!parsed.success) {
    for (const entry of entries) delete entry.allowsAll
    return
  }
  for (const entry of entries) {
    const device = parsed.output.sessions[entry.conversation.snapshot.sessionId]
    if (entry.allowsAll && device) entry.allowedBy = device
  }
}
