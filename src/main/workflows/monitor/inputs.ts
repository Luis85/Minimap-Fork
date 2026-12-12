import * as v from 'valibot'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import { definitionSettingsSchema, valueTypes } from '../../../shared/workflows/settings'
import type { EngineValues } from '../../../shared/workflows/engine'
export function inputs(definition: WorkflowDefinition, values: EngineValues) {
  const config = v.safeParse(definitionSettingsSchema, definition.settings ?? {})
  if (!config.success) return undefined
  const { startFields, variables } = config.output
  const result: EngineValues = {}
  for (const [prefix, fields] of [
    ['start', startFields],
    ['vars', variables]
  ] as const) {
    for (const field of fields) {
      const key = prefix + '.' + field.name
      const entry = prefix === 'start' ? (values[key] ?? field.default) : field.default
      if (entry === undefined && !field.required) continue
      if (field['secret'] || field['sensitive'] || field['secretRef'] || !v.is(valueTypes[field.type], entry))
        return undefined
      if (typeof entry !== 'string' && typeof entry !== 'boolean' && typeof entry !== 'number') return undefined
      result[key] = entry
    }
  }
  return Object.keys(values).every((key) => key.startsWith('start.') && Object.hasOwn(result, key)) ? result : undefined
}
