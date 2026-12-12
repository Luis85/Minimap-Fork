import * as v from 'valibot'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import { definitionSettingsSchema, validFieldValue, type WorkflowField } from '../../../shared/workflows/settings'
import type { EngineValues } from '../../../shared/workflows/engine'
function valid(field: WorkflowField, entry: unknown): entry is EngineValues[string] {
  if (field['secret'] || field['sensitive'] || field['secretRef']) return false
  return validFieldValue(field.type, entry)
}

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
      if (!valid(field, entry)) return undefined
      result[key] = entry
    }
  }
  return Object.keys(values).every((key) => key.startsWith('start.') && Object.hasOwn(result, key)) ? result : undefined
}
