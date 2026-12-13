/** Entwurfsdaten im Browser-Tab. Andere Notizfelder gehören nicht in die Vorschau. */
import * as v from 'valibot'
import { MAX_PAGE_KEYS, MAX_TARGETS, pageRectSchema } from '../browser-marking'
import { isStudioId } from './ids'

const id = (prefix: 'an' | 'pr') =>
  v.pipe(
    v.string(),
    v.check((value) => isStudioId(prefix, value))
  )
const text = (max: number) => v.pipe(v.string(), v.maxLength(max))
const length = v.pipe(v.number(), v.minValue(0), v.maxValue(1_000_000))
const noteRevision = v.pipe(v.number(), v.integer(), v.minValue(1))

const noteTargetSchema = v.object({
  role: text(64),
  name: text(200),
  tag: v.optional(text(64)),
  classes: v.optional(v.pipe(v.array(text(256)), v.maxLength(64))),
  ancestors: v.optional(
    v.pipe(v.array(v.object({ role: text(64), name: text(200), key: v.optional(text(256)) })), v.maxLength(3))
  ),
  path: v.optional(text(500)),
  testId: v.optional(text(256)),
  htmlId: v.optional(text(256)),
  box: v.optional(pageRectSchema),
  confirmed: v.optional(v.literal(true))
})

export const noteDraftSchema = v.object({
  id: id('an'),
  editing: v.optional(v.boolean()),
  baseVersion: v.optional(text(200)),
  baseRevision: v.optional(noteRevision),
  createdAt: v.optional(v.pipe(v.string(), v.isoTimestamp())),
  review: v.optional(v.picklist(['open', 'in-review', 'resolved'])),
  prototype: id('pr'),
  route: text(2048),
  viewport: v.object({ width: length, height: length }),
  targets: v.optional(v.pipe(v.array(noteTargetSchema), v.maxLength(MAX_TARGETS))),
  area: v.optional(
    v.object({
      x: pageRectSchema.entries.x,
      y: pageRectSchema.entries.y,
      width: length,
      height: length,
      scrollY: v.optional(length)
    })
  ),
  pageKeys: v.optional(v.pipe(v.array(text(256)), v.maxLength(MAX_PAGE_KEYS))),
  captureId: v.optional(v.pipe(v.string(), v.regex(/^cp-[0-9a-hjkmnp-tv-z]{18}$/)))
})

export type NoteDraftFields = v.InferOutput<typeof noteDraftSchema>
