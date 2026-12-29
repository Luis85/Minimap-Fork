/**
 * Die letzte Wahl des Besitzers je nativer Session (E329) in einer eigenen Datei. In `native-sessions.json` stünde sie im
 * Weg: Deren Schema ist streng, eine ältere App hielte wegen des fremden Felds alle Chats für kaputt.
 *
 * Jeder Eintrag nennt die letzten zwei Aufträge, die er kennt. Hat danach eine ältere App weitergearbeitet, gilt er nicht mehr,
 * sondern wie vor E329 die Wahl des letzten Laufs. Ist die Datei unlesbar, gilt bis zur nächsten Wahl „Nur lesen“ (E133).
 */
import * as v from 'valibot'
import { identifier, options } from '../../../shared/sessions/native-values'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry } from '../../ports/native-history'
import { writeFailure } from '../../ports/stored-content'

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

const turnOf = ({ conversation }: NativeEntry, fromEnd: -1 | -2) => conversation.history.at(fromEnd)?.commandId ?? null
const known = (entry: NativeEntry) => ({ turn: turnOf(entry, -1), after: turnOf(entry, -2) })

/**
 * Kennt der Eintrag den letzten Auftrag? Einen, den der Verlauf nicht hat, schrieb ein Abbruch zwischen beiden Dateien.
 * Dann endet der Verlauf mit dem Auftrag davor, sonst hat danach eine ältere App weitergearbeitet.
 */
function isCurrent(entry: NativeEntry, { turn, after }: Known): boolean {
  const last = turnOf(entry, -1)
  if (turn === last) return true
  const isMissing = turn !== null && !entry.conversation.history.some(({ commandId }) => commandId === turn)
  return isMissing && (after === undefined || after === last)
}

function readOnly({ conversation }: NativeEntry): NativeEntry['ownerOptions'] {
  const last = conversation.snapshot.lastRun?.config
  return last && { model: last.model, effort: last.effort, profile: 'read-only' }
}

function chosen(entries: readonly NativeEntry[]): Stored {
  return Object.fromEntries(
    entries.flatMap((entry) =>
      entry.ownerOptions
        ? [[entry.conversation.snapshot.sessionId, { ...known(entry), options: entry.ownerOptions }]]
        : []
    )
  )
}

export function ownerOptionsFile(data: Pick<AppData, 'read' | 'update'>) {
  /** Was in der Datei steht; ohne bekannten Stand schreibt der nächste Aufruf auf jeden Fall. */
  let written: string | undefined
  return {
    /** Trägt die Wahl in die gelesenen Einträge ein. */
    restore(entries: readonly NativeEntry[]): void {
      const read = data.read(APP_FILES.nativeOwnerOptions)
      if (read.ok && read.value === undefined) {
        written = JSON.stringify({})
        return
      }
      const parsed = read.ok ? v.safeParse(file, read.value) : undefined
      for (const entry of entries) {
        if (!parsed?.success) {
          entry.ownerOptions = readOnly(entry)
          continue
        }
        const stored = parsed.output.sessions[entry.conversation.snapshot.sessionId]
        if (stored && isCurrent(entry, stored)) entry.ownerOptions = stored.options
      }
    },
    /** Schreibt nur, wenn sich eine Wahl oder ihr letzter Auftrag geändert hat, nicht bei jedem Ereignis. */
    save(entries: readonly NativeEntry[]): NativeReply<true> {
      const sessions = chosen(entries)
      const next = JSON.stringify(sessions)
      if (next === written) return { value: true }
      const failure = writeFailure(data.update(APP_FILES.nativeOwnerOptions, () => ({ format: 1, sessions })))
      if (failure) return { reason: failure === 'io' ? 'storage' : failure }
      written = next
      return { value: true }
    }
  }
}
