/**
 * Die Zuordnung Prototyp → Session, lokal in den App-Daten je Umgebung (N14,
 * Spike 07 §1): `studio.json` mit `{ <Umgebung>: { <Prototyp-ID>: <Session-ID> } }`.
 * Nie in der eingecheckten Prototyp-Datei. Gelesen mit Valibot; ungültige
 * Einträge fallen weg. Eine Session kann zu mehreren Prototypen gehören, ein
 * Prototyp hat höchstens eine.
 */
import * as v from 'valibot'
import { sessionIdSchema, type AbsolutePath, type SessionId } from '../../shared/brands'
import { isStudioId } from '../../shared/studio/ids'
import { isRecord } from '../../shared/util/as-object'
import { APP_FILES, type AppData } from '../ports/app-data'

/** So viele Zuordnungen je Umgebung merkt sich die App höchstens. */
const MAX_ASSIGNMENTS = 1_000

function readAssignments(value: unknown): Record<string, SessionId> {
  if (!isRecord(value)) return {}
  const out: Record<string, SessionId> = {}
  for (const [id, session] of Object.entries(value).slice(0, MAX_ASSIGNMENTS)) {
    const parsed = v.safeParse(sessionIdSchema, session)
    if (isStudioId('pr', id) && parsed.success) out[id] = parsed.output
  }
  return out
}

export interface StudioAssignments {
  /** Die Zuordnungen einer Umgebung; ohne lesbare Datei keine. */
  of(environment: AbsolutePath): Record<string, SessionId>
  /** Ordnet einem Prototyp eine Session zu; `undefined` hebt die Zuordnung auf. Wirft, wenn die Datei nicht geht. */
  assign(environment: AbsolutePath, prototype: string, session: SessionId | undefined): void
}

export function createStudioAssignments(appData: AppData): StudioAssignments {
  function of(environment: AbsolutePath): Record<string, SessionId> {
    try {
      const all = appData.read(APP_FILES.studio)
      return readAssignments(isRecord(all) ? all[environment] : undefined)
    } catch {
      return {}
    }
  }

  function assign(environment: AbsolutePath, prototype: string, session: SessionId | undefined): void {
    appData.update(APP_FILES.studio, (current) => {
      const all = isRecord(current) ? current : {}
      const own = readAssignments(all[environment])
      if (session === undefined) delete own[prototype]
      else own[prototype] = session
      return { ...all, [environment]: Object.keys(own).length ? own : undefined }
    })
  }

  return { of, assign }
}
