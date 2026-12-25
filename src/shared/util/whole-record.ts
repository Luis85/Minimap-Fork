/**
 * Ein Record von Valibot, dem kein Feld still fehlt, für Eingaben von außen (agenten-zugriff/41, MCP41-3): `v.record`
 * lässt `__proto__`, `prototype` und `constructor` ohne Befund fallen. In einem Filter fiele damit eine Bedingung weg.
 */
import * as v from 'valibot'
import { asObject } from './as-object'

/** Diese Namen lässt Valibot in jedem Record fallen. */
const DROPPED = ['__proto__', 'prototype', 'constructor']

/**
 * Wie `v.record`, aber ein Name, den es fallen ließe, ist ein Befund an seinem Feld. Das erzeugte JSON-Schema ist
 * dasselbe. Nicht für gespeicherte Dateien: Eine, die heute gelesen wird, bliebe sonst unlesbar.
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
