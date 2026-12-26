/**
 * Die Grenzen der Eingabe für eine Änderung am Ticket, einmal für den Vertrag des Fensters (`workflow.update`), die API
 * der Erweiterungen und die Operationen `board.*` (workflow-board/72).
 */
import * as v from 'valibot'

/** Die Stelle eines Kriteriums, ab 0. */
export const criterionIndex = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10_000))

/** Ein Kriterium, wie die Datei es nennt; kann leer sein. */
export const criterionLabel = v.pipe(v.string(), v.maxLength(5_000))

/** Ein neues Kriterium, wie es in der Datei steht. */
export const criterionToAdd = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(500))

/** So viele Sessions löst eine Änderung höchstens. */
export const MAX_UNLINKED_SESSIONS = 50
