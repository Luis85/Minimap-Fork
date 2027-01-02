/** Kennzahlen der lokalen Werkzeuganalyse (kosten/26). */
import { describe, expect, it } from 'vitest'
import { toolAnalysis, toolDuration, toolGroup, toolTrend } from '@src/renderer/src/costs/tool-analysis'
import { sid } from '@tests/fakes/session-id'

describe('Werkzeuganalyse', () => {
  const stat = {
    sessionId: sid('a'),
    provider: 'claude',
    day: '2026-01-01',
    name: 'Read',
    calls: 2,
    failed: 0,
    succeeded: 0,
    timed: 0,
    durationMs: 0
  }
  it('gewichtet nach gemessenen Aufrufen und zählt nur bekannte Ausgänge zur Fehlerquote', () => {
    const result = toolAnalysis(
      [
        stat,
        { ...stat, sessionId: sid('b'), failed: 1, timed: 1, durationMs: 100 },
        { ...stat, day: '2026-01-02', calls: 3, succeeded: 3, timed: 3, durationMs: 900 },
        { ...stat, name: 'Write' }
      ],
      'Read'
    )
    expect(result.tools.map((row) => row.key)).toEqual(['Read', 'Write'])
    expect(result.total).toMatchObject({ calls: 7, unknown: 3, failureRate: 0.25, average: 250 })
    expect(result.days).toMatchObject([
      { key: '2026-01-02', failureRate: 0, average: 300 },
      { key: '2026-01-01', failureRate: 1, average: 100 }
    ])
  })
  it('lässt Lücken in beiden Tagesachsen und ordnet undatierte Aufrufe keinem Tag zu', () => {
    const { days } = toolAnalysis(
      [stat, { ...stat, day: '2026-01-03', timed: 1, durationMs: 500, succeeded: 2 }, { ...stat, day: '' }],
      ''
    )
    const chart = toolTrend(days, '2026-01-07', 'all')
    expect(chart?.bars).toMatchObject([
      { position: 0.5 / 3, average: undefined, rate: undefined },
      { position: 2.5 / 3, average: 1, rate: 0 }
    ])
    expect(toolTrend(days, '2026-01-07', 7)?.bars[1]?.position).toBe(2.5 / 7)
    expect(toolTrend([], '2026-01-07', 'all')).toBeUndefined()
  })
  it('trennt fehlende Werte von gemessenen Nullen', () => {
    expect(toolAnalysis([stat], '').total).toMatchObject({ average: undefined, failureRate: undefined })
    expect(toolAnalysis([{ ...stat, timed: 1, succeeded: 1 }], '').total).toMatchObject({ average: 0, failureRate: 0 })
    expect(toolDuration(undefined)).toBe('–')
    expect(toolDuration(0)).toBe('0 ms')
    expect(toolDuration(0.1)).toBe('< 1 ms')
    expect(toolDuration(61000)).toBe('1 min 1 s')
  })
  it('trennt den Minimap-Server von ähnlich benannten Servern und gewöhnlichen Werkzeugen', () => {
    expect(['mcp__minimap__open', 'mcp__minimap_dev__open', 'open'].map(toolGroup)).toEqual([
      'minimap',
      'mcp',
      'ordinary'
    ])
  })
})
