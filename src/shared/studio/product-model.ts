import * as v from 'valibot'
import { ecsExpectedSchema } from './ecs-revisions'

const gap = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(100))
const text = v.pipe(v.string(), v.maxLength(500_000))
const revision = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
export const productModelSchema = v.strictObject({
  objects: text,
  groups: v.pipe(v.array(text), v.maxLength(100)),
  copy: v.nullable(v.strictObject({ major: revision, base: gap, gap })),
  idea: v.pipe(v.string(), v.maxLength(4000))
})
export type ProductModel = v.InferOutput<typeof productModelSchema>
export function emptyModel(): ProductModel {
  return { objects: '', groups: [], copy: null, idea: '' }
}
export const productCommandSchema = v.variant('action', [
  v.strictObject({ action: v.literal('load') }),
  v.strictObject({
    action: v.literal('save'),
    expected: v.nullable(ecsExpectedSchema),
    model: productModelSchema,
    origin: v.picklist(['manual', 'proposal', 'copy'])
  }),
  v.strictObject({ action: v.literal('activate'), expected: ecsExpectedSchema }),
  v.strictObject({ action: v.literal('reset') })
])
export type ProductCommand = v.InferOutput<typeof productCommandSchema>
const view = v.strictObject({
  model: productModelSchema,
  expected: v.nullable(ecsExpectedSchema),
  active: v.nullable(v.strictObject({ gap, revision }))
})
export type ProductView = v.InferOutput<typeof view>
export const productResponseSchema = v.union([
  view,
  v.strictObject({ reason: v.picklist(['conflict', 'unavailable', 'invalid', 'full', 'incompatible']) })
])
export type ProductResponse = v.InferOutput<typeof productResponseSchema>
