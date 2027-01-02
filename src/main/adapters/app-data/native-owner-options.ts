/**
 * Die letzte Wahl des Besitzers je nativer Session (E329) im alten Bestand; seit dem Umzug (remote-control/375) steht sie
 * am Chat. In `native-sessions.json` stand sie im Weg: Deren Schema ist streng, eine ältere App hielte wegen des fremden
 * Felds alle Chats für kaputt.
 *
 * Jeder Eintrag nennt die letzten zwei Aufträge, die er kennt. Hat danach eine ältere App weitergearbeitet, gilt er nicht mehr,
 * sondern wie vor E329 die Wahl des letzten Laufs. Ist die Datei unlesbar, gilt bis zur nächsten Wahl „Nur lesen“ (E133).
 */
import * as v from 'valibot'
import { identifier, options } from '../../../shared/sessions/native-values'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { NativeEntry } from '../../ports/native-history'

const file = v.strictObject({
  format: v.literal(1),
  sessions: v.record(
    v.string(),
    // `after` ist der Auftrag davor; ohne Angabe schrieb den Eintrag eine Fassung, die ihn noch nicht kannte.
    v.strictObject({ turn: v.nullable(identifier), after: v.optional(v.nullable(identifier)), options })
  )
})
type Stored = v.InferOutput<typeof file>['sessions']
type Known = Omit<Stored[string], 'options'>

const lastTurn = ({ conversation }: NativeEntry) => conversation.history.at(-1)?.commandId ?? null

/**
 * Kennt der Eintrag den letzten Auftrag? Einen, den der Verlauf nicht hat, schrieb ein Abbruch zwischen beiden Dateien.
 * Dann endet der Verlauf mit dem Auftrag davor, sonst hat danach eine ältere App weitergearbeitet.
 */
function isCurrent(entry: NativeEntry, { turn, after }: Known): boolean {
  const last = lastTurn(entry)
  if (turn === last) return true
  const isMissing = turn !== null && !entry.conversation.history.some(({ commandId }) => commandId === turn)
  return isMissing && (after === undefined || after === last)
}

function readOnly({ conversation }: NativeEntry): NativeEntry['ownerOptions'] {
  const last = conversation.snapshot.lastRun?.config
  return last && { model: last.model, effort: last.effort, profile: 'read-only' }
}

/** Trägt die Wahl aus dem alten Bestand in die gelesenen Einträge ein. */
export function restoreOwnerOptions(data: Pick<AppData, 'read'>, entries: readonly NativeEntry[]): void {
  const read = data.read(APP_FILES.nativeOwnerOptions)
  if (read.ok && read.value === undefined) return
  const parsed = read.ok ? v.safeParse(file, read.value) : undefined
  for (const entry of entries) {
    if (!parsed?.success) {
      entry.ownerOptions = readOnly(entry)
      continue
    }
    const stored = parsed.output.sessions[entry.conversation.snapshot.sessionId]
    if (stored && isCurrent(entry, stored)) entry.ownerOptions = stored.options
  }
}
