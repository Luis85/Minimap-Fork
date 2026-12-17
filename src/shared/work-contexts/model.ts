/**
 * Arbeitsstände (M15, Ticket 49): Daten, Grenzen und Gründe des privaten Bestands.
 * Ein Arbeitsstand gehört zu einem lokalen Projekt, nicht zu einer Session, einem
 * Ordnerpfad oder einer Git-Historie (ADR 0027). Jede Änderung ergibt eine neue
 * Revision; die erste entsteht mit dem Anlegen (ADR 0028, Historie in Ticket 50).
 */
import * as v from 'valibot'

/** Höchstlängen, gleich an der Portgrenze und im Vertrag. */
export const WORK_CONTEXT_LIMITS = { title: 200, content: 1_000_000 } as const

/**
 * Warum der Bestand eine Anfrage ablehnt. `invalid`: Eingabe außerhalb der Grenzen;
 * `not-found`: kein Stand mit dieser ID in diesem Projekt; `stale`: die Ausgangsrevision
 * ist nicht mehr die aktuelle; `busy`: ein anderer Schreiber hält die Sperre; `corrupt`:
 * Datei oder Zeilen passen nicht zum Schema; `unsupported-version`: eine neuere Fassung
 * der App schrieb den Bestand, er bleibt unberührt; `storage`: sonst nicht nutzbar.
 */
export const WORK_CONTEXT_REASONS = [
  'invalid',
  'not-found',
  'stale',
  'busy',
  'corrupt',
  'unsupported-version',
  'storage'
] as const
export type WorkContextReason = (typeof WORK_CONTEXT_REASONS)[number]

/**
 * Warum sich eine Arbeitskopie nicht automatisch einem Projekt zuordnen lässt
 * (Forschung 48): `moved` derselbe Ordner oder dasselbe Repository an anderem Ort,
 * `path-reused` am bekannten Pfad liegt ein anderer Ordner oder ein anderes Repository,
 * `unreadable` der Git-Ordner lässt sich nicht eindeutig lesen. Dann braucht es eine
 * manuelle Wiederverknüpfung; nichts wird verbunden.
 */
export const UNCLEAR_CAUSES = ['moved', 'path-reused', 'unreadable'] as const
export type UnclearCause = (typeof UNCLEAR_CAUSES)[number]

/** Woher eine Revision stammt. Ticket 50 und 51 ergänzen Agenten, Übernahmen und Wiederherstellung. */
export const REVISION_ORIGINS = ['user'] as const

const id = v.pipe(v.string(), v.uuid())
const stamp = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const revisionNumber = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const text = (max: number) =>
  v.pipe(
    v.string(),
    v.maxLength(max),
    v.check((value) => !value.includes('\0'))
  )
export const workContextTitle = v.pipe(text(WORK_CONTEXT_LIMITS.title), v.trim(), v.nonEmpty())
export const workContextContent = text(WORK_CONTEXT_LIMITS.content)

export const workContextFields = {
  id,
  projectId: id,
  title: text(WORK_CONTEXT_LIMITS.title),
  /** Die aktuelle Revision; Änderungen nennen sie als Ausgangsrevision. */
  revision: revisionNumber,
  created: stamp,
  updated: stamp
}
export const workContextSummarySchema = v.object(workContextFields)
export type WorkContextSummary = v.InferOutput<typeof workContextSummarySchema>

export const workContextSchema = v.object({ ...workContextFields, content: workContextContent })
export type WorkContext = v.InferOutput<typeof workContextSchema>

export const workContextRevisionSchema = v.object({
  id,
  revision: revisionNumber,
  /** Die Bestandsgeneration der Transaktion, die die Revision schrieb. */
  generation: revisionNumber,
  origin: v.picklist(REVISION_ORIGINS),
  title: workContextFields.title,
  content: workContextContent,
  created: stamp
})
export type WorkContextRevision = v.InferOutput<typeof workContextRevisionSchema>

export const idSchema = id
export const revisionSchema = revisionNumber

/**
 * Warum eine Anfrage aus einem Fenster scheitert: die Gründe des Bestands, dazu `no-environment`
 * (das Fenster zeigt keinen Ordner) und `unavailable` (den Ordner gibt es nicht mehr).
 */
export const WORK_CONTEXT_ACCESS_REASONS = [...WORK_CONTEXT_REASONS, 'no-environment', 'unavailable'] as const
export type WorkContextAccessReason = (typeof WORK_CONTEXT_ACCESS_REASONS)[number]

/** Ein Ergebnis für ein Fenster; `relink`, wenn die Arbeitskopie erst manuell zuzuordnen ist. */
export type WorkContextAccess<T> =
  | { value: T }
  | { reason: WorkContextAccessReason }
  | { reason: 'relink'; cause: UnclearCause }
