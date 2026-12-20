/**
 * Die Eingabe des MCP-Werkzeugs `events_since` (architecture/126, erweiterungen/17, Q35): ein Agent liest aus dem
 * Journal der Ereignisse nach, nur zum Lesen, wie `events.since` (`../contract/events/since.ts`). Sie nennt einen
 * Cursor (die `id` des letzten gesehenen Ereignisses; ohne liest es ab dem ältesten, das das Journal hält), optional
 * Namen, einen Filter `where` wie `events.subscribe` und eine kleinere Seite.
 *
 * Leicht gehalten: `./tools.ts` und viele andere laden diese Datei, darum nicht den Katalog (`../contract/events`).
 * Die Namen prüft hier nur ihre Form; ob sie im Katalog stehen und `where` zu ihnen passt, prüft der Werkzeugsatz
 * (`main/adapters/extension-tools/toolset.ts`). Seite und Cursor: `./events-since-page.ts`.
 */
import * as v from 'valibot'
import { eventIdSchema } from '../brands'
import { whereSchema } from '../contract/events/where'

/** So viele Namen nimmt eine Frage höchstens, wie `events.subscribe`. */
const SINCE_NAMES = 200

/** Die größte Seite: `JOURNAL_PAGE` (`../contract/events/since.ts`, ein Test hält beide gleich). */
export const SINCE_LIMIT = 500

/** Ein Name des Katalogs `<bereich>.<was-geschah>` oder ein eigener `ext.<id>.<was-geschah>`, nur der Form nach. */
const EVENT_NAME = /^(?:ext\.[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*|[a-z]+(?:-[a-z]+)*\.[a-z]+(?:-[a-z]+)*)$/

/** Die Eingabe von `events_since`. */
export const eventsSinceInput = v.strictObject({
  cursor: v.optional(eventIdSchema),
  names: v.optional(
    v.pipe(v.array(v.pipe(v.string(), v.maxLength(140), v.regex(EVENT_NAME))), v.minLength(1), v.maxLength(SINCE_NAMES))
  ),
  where: v.optional(whereSchema),
  limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(SINCE_LIMIT)))
})
export type EventsSinceQuery = v.InferOutput<typeof eventsSinceInput>
