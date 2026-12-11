/**
 * „automatisch“ (always-on-agents/06, Spec Q17): die IDs der Sessions, die der
 * Autopilot gestartet hat, in `userData/automatic-sessions.json`, für alle
 * Umgebungen in einer Datei. Höchstens `AUTOMATIC_KEPT`, die ältesten fallen
 * weg; gegen die Liste einer Umgebung wird nicht aufgeräumt, denn sie kennt die
 * Sessions der anderen nicht. Die Zuordnung ist rein und steht in
 * `src/shared/sessions/automatic.ts`.
 */
import type { SessionId } from '../../shared/brands'
import { automaticIdsFrom, rememberAutomatic } from '../../shared/sessions/automatic'
import { APP_FILES, type AppData } from '../ports/app-data'

/** So viele IDs bleiben gespeichert. */
const AUTOMATIC_KEPT = 500

interface AutomaticSessionsStore {
  /** Die gemerkten IDs; leer, solange die Datei nicht lesbar ist. */
  ids(): ReadonlySet<SessionId>
  /** Merkt die ID. `true`, wenn sie neu war; schreibt nur dann. */
  add(id: SessionId): boolean
}

/**
 * Gibt es die Datei nicht oder enthält sie kein JSON, beginnt der Speicher leer.
 * Ist sie nur gerade nicht lesbar, bleibt sie unberührt: `ids()` ist dann leer,
 * `add` schreibt nichts, und der nächste Aufruf liest erneut.
 */
export function createAutomaticSessionsStore(data: AppData, kept = AUTOMATIC_KEPT): AutomaticSessionsStore {
  let known: SessionId[] | undefined
  let set: ReadonlySet<SessionId> = new Set()

  function load(): SessionId[] | undefined {
    if (known) return known
    let stored: unknown
    try {
      stored = data.read(APP_FILES.automaticSessions)
    } catch {
      // Der Port wirft, wenn die Datei nicht lesbar ist (`AppData.read`): Nicht lesbar heißt nicht leer.
      return undefined
    }
    known = automaticIdsFrom(stored)
    set = new Set(known)
    return known
  }

  return {
    ids: () => (load() ? set : new Set()),
    add(id) {
      const current = load()
      if (!current) return false
      const next = rememberAutomatic(current, id, kept)
      if (!next) return false
      // Erst nach dem Schreiben im Speicher: Schlägt es fehl, gilt die ID als nicht gemerkt.
      data.update(APP_FILES.automaticSessions, () => ({ ids: next }))
      known = next
      set = new Set(next)
      return true
    }
  }
}
