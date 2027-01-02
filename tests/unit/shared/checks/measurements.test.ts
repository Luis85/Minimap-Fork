/** Was aus den Zeiten der Checks folgt (checks/07, 08). */
import { describe, expect, it } from 'vitest'
import { metricsOf, readMeasurements, settled, type Measurement } from '@src/shared/checks/measurements'

const one = (run: string, over: Partial<Measurement> = {}): Measurement => ({
  ...{ run, check: 'lint', startedAt: Number(run.replaceAll(/\D/g, '')) || 0, durationMs: 1000, waitedMs: 0 },
  state: 'passed',
  ...over
})
const series = (times: number[]) => times.map((durationMs, at) => one('l' + (at + 1), { durationMs, commit: 'c' + at }))

describe('metricsOf', () => {
  it('typisch und längste zählen nur bestandene Läufe, die übrigen stehen getrennt', () => {
    const runs = [
      ...series([1000, 3000, 2000]),
      one('l4', { state: 'failed', durationMs: 10 }),
      one('l5', { state: 'cancelled', durationMs: 90_000 }),
      one('l6', { state: 'broken', durationMs: 600_000 })
    ]
    expect(metricsOf('lint', runs, 0)).toMatchObject({
      ...{ runs: 6, passed: 3, failed: 1, cancelled: 1, broken: 1 },
      ...{ typicalMs: 2000, longestMs: 3000, lastMs: 10, failedShare: 0.25 }
    })
  })

  it('ohne bestandenen Lauf gibt es keine typische Dauer, vor dem Zeitraum zählt nichts', () => {
    expect(metricsOf('lint', [one('l1', { state: 'failed' })], 0)).not.toHaveProperty('typicalMs')
    expect(metricsOf('lint', series([1000, 1000]), 2)).toMatchObject({ runs: 1 })
  })

  it('nennt den Commit, ab dem es deutlich länger dauert, und sonst keinen', () => {
    const slow = [1000, 1100, 900, 1000, 5000, 5200, 4900]
    expect(metricsOf('lint', series(slow), 0).slowerSince).toBe('c4')
    expect(metricsOf('lint', series(slow.toReversed()), 0)).not.toHaveProperty('slowerSince')
    expect(metricsOf('lint', series([1000, 1100, 900, 1000, 1100, 1050]), 0)).not.toHaveProperty('slowerSince')
    // Ein einzelner Ausreißer ist kein Verlauf.
    expect(metricsOf('lint', series([1000, 1000, 1000, 9000, 1000, 1000]), 0)).not.toHaveProperty('slowerSince')
  })

  it('eine Gruppe nennt die typische Dauer ihrer Checks aus bestandenen Läufen', () => {
    const group = one('g1', { check: 'alles', durationMs: 4000 })
    const broken = one('g2', { check: 'alles', state: 'failed' })
    const runs = [
      ...[group, one('k1', { calledBy: 'g1' }), one('k2', { check: 'tests', calledBy: 'g1', durationMs: 3000 })],
      ...[broken, one('k3', { calledBy: 'g2', durationMs: 99_000 })]
    ]
    expect(metricsOf('alles', runs, 0).parts).toEqual([
      { name: 'lint', typicalMs: 1000 },
      { name: 'tests', typicalMs: 3000 }
    ])
  })
})

it('das Warten eines Checks zählt auch bei der Gruppe nicht, und ihr Commit gilt für ihn', () => {
  const runs = [
    one('g1', { check: 'alles', durationMs: 10_000 }),
    one('g2', { check: 'schnell', durationMs: 9000, calledBy: 'g1' }),
    one('k1', { durationMs: 1000, waitedMs: 7000, calledBy: 'g2' })
  ]
  const origins = [{ run: 'g1', commit: 'abc', uncommitted: true as const }]
  expect(settled(runs, origins)).toMatchObject([
    { durationMs: 3000, waitedMs: 7000, commit: 'abc', uncommitted: true },
    { durationMs: 2000, waitedMs: 7000, commit: 'abc' },
    { durationMs: 1000, waitedMs: 7000, commit: 'abc' }
  ])
})

it('liest nur, was gilt', () => {
  expect(readMeasurements([one('l1'), { run: 'kaputt' }, 7])).toEqual([one('l1')])
  expect(readMeasurements(undefined)).toEqual([])
})
