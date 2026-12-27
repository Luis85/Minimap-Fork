/**
 * Records von Valibot, denen kein Feld still fehlt: `v.record` lässt `__proto__`, `prototype` und `constructor` ohne
 * Befund fallen. `wholeRecord` weist einen solchen Namen ab, für Eingaben von außen (agenten-zugriff/41, MCP41-3); in
 * einem Filter fiele sonst eine Bedingung weg. `keptRecord` behält ihn, für Werte unter Kennungen, die schon
 * gespeichert sind (agent-driven-interactions/82).
 */
import * as v from 'valibot'
import { asObject } from './as-object'

/** Diese Namen lässt Valibot in jedem Record fallen. */
const DROPPED = ['__proto__', 'prototype', 'constructor']

/**
 * Wie `v.record`, aber ein Name, den es fallen ließe, ist ein Befund an seinem Feld. Das erzeugte JSON-Schema ist
 * dasselbe. Nicht für gespeicherte Dateien: Eine, die heute gelesen wird, bliebe sonst unlesbar. Ausgenommen sind Werte,
 * deren Leser den Befund auffängt (`readSetting` in `../setting-definitions/read.ts`).
 */
export const wholeRecord = <Key extends v.GenericSchema<string>, Value extends v.GenericSchema>(
  key: Key,
  value: Value
) =>
  v.pipe(
    v.unknown(),
    v.rawCheck(({ dataset, addIssue }) => {
      const input = asObject(dataset.value)
      for (const name of DROPPED.filter((one) => Object.hasOwn(input, one)))
        addIssue({ path: [{ type: 'object', origin: 'key', input, key: name, value: input[name] }] })
    }),
    v.record(key, value)
  )

/** Was `keptRecord` behält; `__proto__` ist nie eine Kennung und fällt weiter weg. */
const KEPT = DROPPED.filter((name) => name !== '__proto__')

/**
 * Wie `v.record`, aber die Felder `prototype` und `constructor` bleiben, geprüft wie jedes andere. Typ, Befunde und
 * erzeugtes JSON-Schema sind die von `v.record`.
 */
export function keptRecord<Key extends v.GenericSchema<string>, Value extends v.GenericSchema>(key: Key, value: Value) {
  const record = v.record(key, value)
  const entry = v.tuple([key, value])
  const run: (typeof record)['~run'] = (dataset, config) => {
    const input = asObject(dataset.value)
    let read = record['~run'](dataset, config)
    for (const name of KEPT.filter((one) => Object.hasOwn(input, one))) {
      const field = v.safeParse(entry, [name, input[name]])
      if (field.success) read = { ...read, value: { ...asObject(read.value), [name]: field.output[1] } } as typeof read
      else {
        const at = { type: 'object', origin: 'value', input, key: name, value: input[name] } as const
        const found = field.issues.map((issue) => ({ ...issue, path: [at, ...(issue.path?.slice(1) ?? [])] }))
        read = { typed: false, value: read.value, issues: [...(read.issues ?? []), ...found] } as typeof read
      }
    }
    return read
  }
  // `v.config` bindet auch `~standard` an den neuen Lauf.
  return v.config({ ...record, '~run': run }, {})
}
