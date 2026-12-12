/**
 * Ein Eintrag des Zustelljournals als Valibot-Schema (design-studio/17, S5):
 * für das Journal in den App-Daten und den Vertrag. Ungültige Einträge fallen
 * beim Lesen weg.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { HANDOFF_STATES, MAX_HANDOFF_ITEMS, RUN_OUTCOMES } from './handoff'
import { isStudioId, type StudioIdPrefix } from './ids'

const studioIdOf = (prefix: StudioIdPrefix) =>
  v.pipe(
    v.string(),
    v.check((value) => isStudioId(prefix, value))
  )

export const handoffIdSchema = studioIdOf('ho')
export const noteIdSchema = studioIdOf('an')
export const prototypeIdSchema = studioIdOf('pr')

export const handoffRecordSchema = v.object({
  id: handoffIdSchema,
  prototype: prototypeIdSchema,
  session: sessionIdSchema,
  run: v.optional(v.pipe(v.string(), v.maxLength(200))),
  notes: v.pipe(v.array(noteIdSchema), v.minLength(1), v.maxLength(MAX_HANDOFF_ITEMS)),
  state: v.picklist(HANDOFF_STATES),
  path: v.pipe(v.string(), v.maxLength(2000)),
  where: v.picklist(['session', 'window']),
  updatedAt: v.pipe(v.string(), v.maxLength(64)),
  // Neu mit design-studio/18; was nicht passt, gilt als nicht gesetzt, der Eintrag bleibt.
  outcome: v.fallback(v.optional(v.picklist(RUN_OUTCOMES)), undefined),
  reviewed: v.fallback(v.optional(v.pipe(v.array(noteIdSchema), v.maxLength(MAX_HANDOFF_ITEMS))), undefined)
})
