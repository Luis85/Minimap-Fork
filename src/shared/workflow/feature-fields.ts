/**
 * Die Grenzen der Eingabe für Features, einmal für den Vertrag des Fensters (`workflow.create-feature` und die übrigen)
 * und die Operationen `board.*` (workflow-board/80). Welches Feature gemeint ist, sagt `newTicketFields.feature`.
 */
import * as v from 'valibot'

/** Name und Beschreibung; ein Name nur aus Leerraum gilt nicht. */
export const featureText = {
  title: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(1_000)),
  description: v.pipe(v.string(), v.maxLength(2_000))
}

/** Der Ordnername eines neuen Features. Ob er taugt, sagt erst das Anlegen (`FEATURE_SLUG`). */
export const featureSlug = v.pipe(v.string(), v.maxLength(60))

/** Warum ein Feature eingestellt wird; darf leer sein. */
export const sunsetReason = v.pipe(v.string(), v.maxLength(500))

/** So viele Features bekommen höchstens auf einmal ein Epic. */
export const MAX_ASSIGNED_FEATURES = 1_000
