import * as v from 'valibot'
import {
  importDecisionSchema,
  importItemSchema,
  importOptionsSchema,
  importProfileSchema,
  importReasonSchema,
  importStateSchema
} from '../outside-import'
import { none, request } from './define'

const result = <T extends v.GenericSchema>(value: T) =>
  v.union([v.object({ value }), v.object({ reason: importReasonSchema })])
const id = v.pipe(v.string(), v.maxLength(128))
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const flag = result(v.boolean())
const paths = v.array(
  v.pipe(
    v.string(),
    v.nonEmpty(),
    v.maxLength(32767),
    v.check((path) => !/[\0\n\r]/.test(path))
  )
)
export const outsideImport = {
  progress: request('outsideImport.progress', {
    in: v.object({ id }),
    out: v.nullable(
      v.object({
        copied: count,
        skipped: count,
        pending: count,
        failed: count,
        copying: count,
        undone: count,
        files: count,
        bytes: count
      })
    ),
    reads: true
  }),
  state: request('outsideImport.state', { in: none, out: result(importStateSchema), reads: true }),
  select: request('outsideImport.select', {
    in: v.object({ kind: v.picklist(['files', 'folders', 'paths', 'repeat']), paths, id }),
    out: result(v.object({ token: id, sources: paths }))
  }),
  scan: request('outsideImport.scan', { in: v.object({ token: id, options: importOptionsSchema }), out: result(id) }),
  page: request('outsideImport.page', {
    in: v.object({ id, offset: count }),
    out: result(v.object({ items: v.array(importItemSchema), done: v.boolean(), partial: v.boolean() })),
    reads: true
  }),
  start: request('outsideImport.start', {
    in: v.object({ id, decisions: v.array(importDecisionSchema) }),
    out: result(id)
  }),
  control: request('outsideImport.control', {
    in: v.object({ id, action: v.picklist(['cancel', 'resume', 'undo', 'discard', 'removeProfile']) }),
    out: flag
  }),
  saveProfile: request('outsideImport.saveProfile', { in: importProfileSchema, out: flag }),
  budget: request('outsideImport.budget', { in: v.object({ bytes: count }), out: flag })
}
