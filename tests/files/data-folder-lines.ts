import { asObject } from '@src/shared/util/as-object'
/** Die Zeilen, die ein Eintrag braucht: er selbst, oder je Wert von `kind` oder `scope` oben in seiner Eingabe eine. */
export function linesOf(name: string, schema: unknown): string[] {
  const values = new Set<string>()
  const visit = (part: unknown): void => {
    const node = asObject(part)
    for (const key of ['anyOf', 'oneOf', 'allOf']) if (Array.isArray(node[key])) (node[key] as unknown[]).forEach(visit)
    for (const field of ['kind', 'scope']) {
      const found = asObject(asObject(node['properties'])[field])
      for (const value of [found['const'], ...((found['enum'] as unknown[] | undefined) ?? [])])
        if (typeof value === 'string') values.add(value)
    }
  }
  visit(schema)
  return values.size > 1 ? [...values].map((value) => `${name}#${value}`) : [name]
}

/** Was fehlt oder zu viel ist zwischen den Zeilen, die es braucht, und denen, die dastehen. */
export function gaps(wanted: readonly string[], rows: Readonly<Record<string, unknown>>) {
  return {
    without: wanted.filter((line) => !Object.hasOwn(rows, line)),
    unknown: Object.keys(rows).filter((line) => !wanted.includes(line))
  }
}
export const complete = { without: [], unknown: [] }
/** Alle Zeilen `none` und `rule` mit Eingabe oder Probe. */
export const only = <K extends 'none' | 'rule'>(rows: Readonly<Record<string, object>>, files: K, field: string) =>
  Object.entries(rows).filter(([, row]) => 'files' in row && row.files === files && field in row)
