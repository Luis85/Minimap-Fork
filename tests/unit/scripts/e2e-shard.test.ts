// Teile der ersten Stufe in der CI: `run.mjs --shard=<i>/<n>` teilt nach tests/e2e/timings.json (technik/228).
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SPEC_SUFFIX, e2eChunks, timedShard } from '../../../scripts/lib/e2e-plan.mjs'
import { parseTimings } from '../../../scripts/lib/e2e-timings.mjs'

const specs = ['a.e2e.mjs', 'b.e2e.mjs', 'c.e2e.mjs', 'd.e2e.mjs', 'e.e2e.mjs']
const timings = { 'a.e2e.mjs': 10, 'b.e2e.mjs': 10, 'c.e2e.mjs': 30, 'd.e2e.mjs': 5, 'e.e2e.mjs': 5 }

describe('timedShard', () => {
  it('gibt dem i-ten Teil das i-te Stück der Teilung nach Zeit', () => {
    expect([1, 2, 3].map((index) => timedShard(specs, timings, index, 3))).toEqual([
      ['a.e2e.mjs', 'b.e2e.mjs'],
      ['c.e2e.mjs'],
      ['d.e2e.mjs', 'e.e2e.mjs']
    ])
  })

  it('verteilt jede Datei genau einmal, auch ohne Messung für neue Dateien', () => {
    const all = [...specs, 'neu.e2e.mjs']
    const parts = [1, 2, 3].map((index) => timedShard(all, timings, index, 3) ?? [])
    expect(parts.flat().sort()).toEqual([...all].sort())
  })

  it('schätzt eine Datei ohne Messung mit dem Median der gemessenen', () => {
    const measured = { 'a.e2e.mjs': 10, 'b.e2e.mjs': 20, 'c.e2e.mjs': 90 }
    const all = ['a.e2e.mjs', 'b.e2e.mjs', 'c.e2e.mjs', 'neu.e2e.mjs']
    expect(timedShard(all, measured, 2, 2)).toEqual(['c.e2e.mjs', 'neu.e2e.mjs'])
  })

  it('gibt ohne Messung nichts, dann teilt Playwright nach Fällen', () => {
    expect(timedShard(specs, {}, 1, 3)).toBeUndefined()
  })

  it('lässt einen überzähligen Teil leer, wenn es weniger Dateien als Teile gibt', () => {
    expect(timedShard(['a.e2e.mjs', 'b.e2e.mjs'], timings, 3, 3)).toEqual([])
  })

  it('teilt die echte Suite in drei Teile, die um höchstens 20 % auseinanderliegen', () => {
    const folder = new URL('../../../tests/e2e/', import.meta.url)
    const real = readdirSync(new URL('fake/', folder)).filter((name) => name.endsWith(SPEC_SUFFIX))
    const measured = parseTimings(JSON.parse(readFileSync(new URL('timings.json', folder), 'utf8')))
    const seconds = (e2eChunks(real, measured, 3) ?? []).map((chunk) => chunk.seconds)
    expect(seconds).toHaveLength(3)
    expect(Math.max(...seconds) / Math.min(...seconds)).toBeLessThanOrEqual(1.2)
  })
})
