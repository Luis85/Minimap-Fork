/**
 * Ob ein Filter `where` zur Nutzlast eines Ereignisses passt, ohne den Vertrag der Clients (`subscribe.ts`): Auslöser
 * der Workflows (`shared/workflows/triggers.ts`) prüfen damit, und ihr Weg bleibt frei vom ganzen Vertrag (und so von
 * BPMN und xmldom in den Skripten).
 */
import * as v from 'valibot'
import { isExtEventName, type ExtEventName } from './extension'
import { coreEventEntry, type CoreEventName } from './index'
import { whereProblem, whereSchema, type WhereData } from './where'

/**
 * Ob der Filter zum Ereignis `name` passt: für eines des Katalogs gegen das Schema seiner Nutzlast (`whereProblem`);
 * für `ext.<id>.*` kennt nur die laufende Erweiterung das Schema, hier zählt die Form.
 */
export function fitsWhere(name: CoreEventName | ExtEventName, where: WhereData | undefined): boolean {
  if (!where || isExtEventName(name)) return true
  return whereProblem(coreEventEntry(name).payload, where) === undefined
}

/** Ob ein Agent `where` so nennen darf. Die Umgebung setzt Minimap selbst; ein Filter darauf passt nie zu etwas anderem. */
export function filterFits(name: CoreEventName | ExtEventName, where: unknown): boolean {
  if (where === undefined) return true
  const parsed = v.safeParse(whereSchema, where)
  return parsed.success && !('environment' in parsed.output) && fitsWhere(name, parsed.output)
}
