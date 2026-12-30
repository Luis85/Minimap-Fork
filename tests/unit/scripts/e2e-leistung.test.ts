/** Die Leistungsmessung auf Verlangen (remote-control/363): Zeiten je Weg, was fehlt, und die Datei. */
import { describe, expect, it, vi } from 'vitest'
import {
  measureWays,
  missingParts,
  performanceReport,
  reportText,
  wayTimes,
  type Phase
} from '../../../scripts/lib/e2e-leistung.mjs'

const times = { count: 3, medianMs: 2, p90Ms: 5, longestMs: 5 }
const recording = {
  operations: [{ name: 'board.read', ...times, totalMs: 9, onThreadMs: 4, errors: 0 }],
  threadCpuMs: 400,
  unnamedMs: 30,
  elapsedMs: 1_000,
  stalls: { count: 1, totalMs: 120, longest: [{ ms: 120, during: ['board.read'] }] }
}
const phase: Phase = { name: 'In Ruhe', ways: [{ name: 'Backlog öffnen', ...times }], recording }

describe('Wege messen', () => {
  it('nennt Anzahl, Median, 90-%-Wert und längsten Lauf', () => {
    const measured = Array.from({ length: 10 }, (_, index) => 100 - index * 10)
    expect(wayTimes('Weg', measured)).toEqual({ name: 'Weg', count: 10, medianMs: 50, p90Ms: 90, longestMs: 100 })
  })

  it('misst reihum nur den Weg, nicht den Rückweg; eine langsame, vollständige Messung gilt', async () => {
    let now = 0
    const order: string[] = []
    const way = (name: string, ms: number) => ({
      name,
      run: async () => void (order.push(name), (now += ms)),
      back: async () => void (now += 1_000)
    })
    const measured = await measureWays([way('a', 60_000), way('b', 5)], 2, () => now)
    expect(order).toEqual(['a', 'b', 'a', 'b'])
    expect(measured.map(({ count, longestMs }) => [count, longestMs])).toEqual([
      [2, 60_000],
      [2, 5]
    ])
    expect(missingParts([{ name: 'In Ruhe', ways: measured, recording }])).toEqual([])
  })

  it('scheitert, wenn ein Weg nicht ankommt, und nennt ihn', async () => {
    const run = vi
      .fn(async () => {})
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error('Zeit um'))
    await expect(measureWays([{ name: 'Backlog öffnen', run }], 3)).rejects.toThrow(
      'Der Weg „Backlog öffnen“ kam in Runde 2 nicht ans Ziel.'
    )
  })
})

it('nennt, was der Messung fehlt: Abschnitte, Zeiten und die Rangliste', () => {
  expect(missingParts([phase])).toEqual([])
  expect(missingParts([])).toEqual(['Es gibt keine Messung.'])
  const without = { name: 'Unter Last', ways: [wayTimes('Backlog öffnen', [])] }
  expect(missingParts([phase, without])).toEqual([
    'Unter Last: „Backlog öffnen“ ohne Zeit',
    'Unter Last: keine Rangliste'
  ])
})

it('nennt Commit, System, Kerne, Speicher und Größe des Projekts, in Datei und Tabelle', () => {
  const measured = { commit: 'a'.repeat(40), project: { Tickets: 400 }, phases: [phase] }
  const report = performanceReport(measured, { platform: 'linux', cores: 8, memoryBytes: 7.6 * 1024 ** 3 })
  expect(report).toEqual({
    version: 1,
    commit: 'a'.repeat(40),
    machine: { platform: 'linux', cores: 8, memoryGb: 8 },
    project: { Tickets: 400 },
    phases: [phase]
  })
  const text = reportText(report)
  for (const part of [
    'linux, 8 Kerne, 8 GB',
    'Tickets: 400',
    '| Backlog öffnen | 3 | 2 | 5 | 5 |',
    '| board.read | 3 |'
  ])
    expect(text).toContain(part)
  expect(text).toContain('Stillstände: 1, zusammen 120 ms, längster 120 ms')
})
