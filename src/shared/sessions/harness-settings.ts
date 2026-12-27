/** Eingaben aus dem Einstellungsfenster. Je Schreibvorgang nur eine Wahl und ihr zuletzt gelesener Stand. */
import * as v from 'valibot'
import { harnessSettings } from '../setting-definitions/harness'
import { settingSchema } from '../setting-definitions/schema'

const fields = harnessSettings['core.harnessLimits'].fields
const list = harnessSettings['core.harnessPatterns']
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const limits = v.strictObject({
  steps: v.exactOptional(count),
  timeMs: v.exactOptional(count),
  costUSD: v.exactOptional(v.pipe(v.number(), v.finite(), v.minValue(fields.costUSD.min)))
})
const patterns = v.pipe(
  v.array(
    v.pipe(v.string(), v.minLength(list.item.minLength), v.maxLength(list.item.maxLength), v.regex(/^[^\r\n]*$/))
  ),
  v.maxLength(list.maxItems)
)

export const harnessValues = v.object({
  all: settingSchema(harnessSettings['core.harnessLimits']),
  folder: v.exactOptional(settingSchema(harnessSettings['core.harnessFolderLimits'])),
  patterns: settingSchema(list)
})

export const harnessChange = v.variant('scope', [
  v.strictObject({ scope: v.picklist(['all', 'folder']), value: limits, seen: v.nullable(limits) }),
  v.strictObject({ scope: v.literal('patterns'), value: patterns, seen: v.nullable(patterns) })
])
export type HarnessChange = v.InferOutput<typeof harnessChange>
export type HarnessValues = v.InferOutput<typeof harnessValues>
