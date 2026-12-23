import * as v from 'valibot'
import { labelName } from './pull-request-watch'

const labels = v.pipe(v.string(), v.parseJson(), v.array(v.looseObject({ name: labelName })))

/** Die Namen der Labels aus `.minimap/pr-labels.json` (`sync-prs`); aus einer ungültigen Datei keine. */
export function projectLabels(text: string): string[] {
  const parsed = v.safeParse(labels, text)
  return parsed.success ? parsed.output.map(({ name }) => name) : []
}
