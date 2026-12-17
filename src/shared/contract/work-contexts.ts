/**
 * Vertrag der Arbeitsstände (M15, Ticket 49): Liste, Anlegen, Lesen und Ändern im Projekt
 * des Ordners dieses Fensters. Den Ordner bestimmt der Hauptprozess, nie die Oberfläche.
 * Navigation und Editor folgen mit Ticket 53.
 */
import * as v from 'valibot'
import {
  idSchema,
  revisionSchema,
  UNCLEAR_CAUSES,
  WORK_CONTEXT_ACCESS_REASONS,
  WORK_CONTEXT_LIMITS,
  workContextSchema,
  workContextSummarySchema,
  type WorkContext,
  type WorkContextAccess,
  type WorkContextSummary
} from '../work-contexts/model'
import { none, request, schemaOf } from './define'

function access<T>(value: v.GenericSchema<unknown, T>) {
  return schemaOf<WorkContextAccess<T>>()(
    v.union([
      v.object({ value }),
      v.object({ reason: v.picklist(WORK_CONTEXT_ACCESS_REASONS) }),
      v.object({ reason: v.literal('relink'), cause: v.picklist(UNCLEAR_CAUSES) })
    ])
  )
}
const summaries = access<WorkContextSummary[]>(v.array(workContextSummarySchema))
const one = access<WorkContext>(workContextSchema)
const title = v.pipe(v.string(), v.maxLength(WORK_CONTEXT_LIMITS.title))
const content = v.pipe(v.string(), v.maxLength(WORK_CONTEXT_LIMITS.content))

export const workContexts = {
  /** Die Stände des Projekts; `relink`, wenn der Ordner erst manuell zuzuordnen ist. */
  list: request('work-contexts.list', { in: none, out: summaries, reads: true }),
  /** Legt einen Stand mit seiner ersten Revision an. */
  create: request('work-contexts.create', { in: v.object({ title, content }), out: one }),
  read: request('work-contexts.read', { in: v.object({ id: idSchema }), out: one, reads: true }),
  /** Ändert gegen die gelesene Revision (`base`); sonst `stale`. */
  update: request('work-contexts.update', {
    in: v.object({ id: idSchema, base: revisionSchema, title: v.optional(title), content }),
    out: one
  })
}
