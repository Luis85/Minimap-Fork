// `keptRecord` (agent-driven-interactions/82): wie `v.record`, nur bleiben `constructor` und `prototype`. Verglichen
// mit `v.record` an zufälligen Objekten, deren besondere Namen in gewöhnliche umbenannt sind.
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { toJson } from '@src/shared/contract/manifest'
import { keptRecord } from '@src/shared/util/whole-record'

const key = v.pipe(v.string(), v.regex(/^[a-z][a-zA-Z]*$/))
const value = v.union([v.pipe(v.string(), v.trim(), v.maxLength(3)), v.array(v.object({ n: v.number() }))])
const kept = keptRecord(key, value)
const plain = v.record(key, value)

/** Eine reproduzierbare Zufallszahl in [0, 1). */
function randomOf(seed: number): () => number {
  let state = seed
  return () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647
}

const ORDINARY: Readonly<Record<string, string>> = { constructor: 'eins', prototype: 'zwei' }
const rename = (name: string): string => (Object.hasOwn(ORDINARY, name) ? (ORDINARY[name] ?? name) : name)
const renamed = (raw: object) => Object.fromEntries(Object.entries(raw).map(([name, item]) => [rename(name), item]))

/** Ausgabe oder die Pfade der Befunde, unabhängig von der Reihenfolge der Felder. */
function outcome(schema: v.GenericSchema, raw: unknown) {
  const read = v.safeParse(schema, raw)
  if (read.success) return { output: renamed(read.output as object) }
  return {
    paths: read.issues.map((issue) => (issue.path ?? []).map((item) => rename(String(item.key))).join('/')).sort()
  }
}

describe('keptRecord', () => {
  it('liest zufällige Objekte wie v.record, ohne constructor und prototype zu verlieren', () => {
    const names = ['constructor', 'prototype', 'toString', 'a', 'b', 'Nein!']
    const values = ['x', ' y ', 'zu lang', 7, null, [{ n: 1 }], [{ n: '1' }]]
    let whole = 0
    for (let seed = 1; seed <= 2_000; seed++) {
      const random = randomOf(seed * 7_919)
      const chosen = names.filter((name) => random() < (name === 'Nein!' ? 0.1 : 0.5))
      const pick = () => values[Math.floor(random() * (random() < 0.7 ? 2 : values.length))]
      const raw = Object.fromEntries(chosen.map((name) => [name, pick()]))
      const got = outcome(kept, raw)
      expect(got, JSON.stringify(raw)).toEqual(outcome(plain, renamed(raw)))
      if ('output' in got && ('eins' in got.output || 'zwei' in got.output)) whole += 1
    }
    expect(whole).toBeGreaterThan(200)
  })

  it('weist ab, was kein Objekt ist, erbt nichts und lässt nur __proto__ weg', () => {
    for (const raw of [null, 'x', 7]) expect(v.is(kept, raw)).toBe(false)
    expect(Object.keys(v.parse(kept, {}))).toEqual([])
    const raw: unknown = JSON.parse('{"__proto__":"x","constructor":"y"}')
    const read = v.parse(kept, raw)
    expect(Object.entries(read)).toEqual([['constructor', 'y']])
    expect(Object.getPrototypeOf(read)).toBe(Object.prototype)
  })

  it('beschreibt sich im Vertrag wie v.record', () => {
    expect(toJson(keptRecord(v.string(), v.number()))).toEqual(toJson(v.record(v.string(), v.number())))
  })
})
