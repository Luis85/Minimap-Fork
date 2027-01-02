/**
 * Das benannte Ergebnis eines Workflows (checks/04, ADR 0068): was ein Aufruf von ihm zurückbekommt. Ohne die Angabe sind
 * es die Ausgaben aller erledigten Schritte, und nennen zwei dasselbe Feld, ist der Ausgang ungewiss. Rein.
 */
import * as v from 'valibot'
import type { WorkflowDefinition } from './model'
import { definitionSettingsSchema } from './settings'

type Values = Record<string, string | number | boolean>
interface Ended {
  values: Values
  /** Die erledigten Schritte. */
  completed: readonly string[]
}

/** Die Ausgaben aller erledigten Schritte; `undefined`, wenn zwei dasselbe Feld nennen. */
function everyOutput({ values, completed }: Ended): Values | undefined {
  const outputs: Values = {}
  for (const [key, value] of Object.entries(values)) {
    const [node, field, ...tail] = key.split('.')
    if (!node || !field || tail.length || !completed.includes(node)) continue
    if (Object.hasOwn(outputs, field)) return undefined
    outputs[field] = value
  }
  return outputs
}

/** Je Feld gilt die letzte Quelle der Liste, deren Schritt erledigt ist; ohne eine fehlt das Feld. */
export function workflowResult({ settings }: Pick<WorkflowDefinition, 'settings'>, ended: Ended): Values | undefined {
  const read = v.safeParse(definitionSettingsSchema, settings ?? {})
  if (!read.success) return undefined
  const { result } = read.output
  if (!result) return everyOutput(ended)
  const outputs: Values = {}
  for (const { name, from } of result) {
    const source = from.findLast(
      (key) => Object.hasOwn(ended.values, key) && ended.completed.includes(key.slice(0, key.indexOf('.')))
    )
    const value = source === undefined ? undefined : ended.values[source]
    if (value !== undefined) outputs[name] = value
  }
  return outputs
}
