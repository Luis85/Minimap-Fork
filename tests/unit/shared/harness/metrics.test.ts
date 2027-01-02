import { it, expect } from 'vitest'
import {
  duration,
  failures,
  metrics,
  occupied,
  pricesFor,
  timings,
  totals,
  withIncoming
} from '@src/shared/harness/metrics'
import { waterfall } from '@src/shared/harness/trace'
import { terminalTurns, type Turn } from '@src/shared/harness/turns'
import { BUILT_IN_PRICES } from '@src/shared/costs/prices'
const [original] = terminalTurns('session', 'claude', [{ kind: 'message', role: 'user', text: 'Frage' }])
const tool = { kind: 'tool' as const, name: 'Test', state: 'failed', at: 10, duration: 20, output: '' }
const turn: Turn = {
  ...original!,
  model: BUILT_IN_PRICES[0]!.model,
  at: 0,
  endedAt: 60,
  inputTokens: 10,
  outputTokens: 20,
  steps: [
    tool,
    { ...tool, at: 20, state: 'completed' },
    { ...tool, at: 25, kind: 'permission', state: 'deny', duration: 2 }
  ],
  meter: { calls: [{ model: 'demo', at: 1, duration: 9 }], models: [], cached: { read: 0, written: 0 } }
}
it('zählt parallele Zeiten nur einmal und unterscheidet Freigabe und Wiederholung', () => {
  expect(
    occupied([
      [10, 30],
      [25, 26],
      [4, 14],
      [32, 33]
    ])
  ).toBe(27)
  expect(duration(turn)).toBe(60)
  expect(timings(turn)).toEqual({ tools: 30, wait: 2, model: 9 })
  expect(failures(turn)).toMatchObject({ failed: 1, denied: 1 })
  expect(failures(turn).recovered.has(1)).toBe(true)
  expect(waterfall(turn).map((s) => s.at)).toEqual([1, 10, 20, 25])
  expect(metrics(turn).elapsed).toBe(60)
})
it('verwechselt fehlende Werte nicht mit null und trennt Ein- und Ausgabe', () => {
  const table = { own: [], builtIn: BUILT_IN_PRICES }
  const money = pricesFor(turn, table)!
  expect(money.total).toBeGreaterThan(0)
  expect(money.total).toBeCloseTo(money.input + money.output)
  // Jeder Teil der Eingabe hat seinen Preis: gelesen, für fünf Minuten und für eine Stunde geschrieben, neu.
  const { prices: price } = BUILT_IN_PRICES[0]!
  const parts = { ...turn.meter!, cached: { read: 1000, written: 300, long: 100 } }
  const mixed = pricesFor({ ...turn, inputTokens: 1310, meter: parts }, table)!
  const { input, cacheRead, cacheWrite5m, cacheWrite1h } = price
  expect(mixed.input).toBeCloseTo((10 * input + 1000 * cacheRead + 200 * cacheWrite5m + 100 * cacheWrite1h) / 1e6, 12)
  // Ältere Läufe kennen den Zwischenspeicher nicht: Lieber keine Schätzung als eine viel zu kleine.
  expect(pricesFor({ ...turn, meter: { calls: [], models: [] } }, table)).toBeUndefined()
  expect(pricesFor({ ...turn, provider: 'other' }, table)).toBeUndefined()
  expect(pricesFor({ ...turn, model: 'other' }, table)).toBeUndefined()
  expect(
    totals([
      turn,
      { ...turn, status: 'completed', metrics: { model: 'demo', failures: 0, cost: 0, tokens: 30, duration: 60 } }
    ])
  ).toMatchObject({ count: 2, done: 1, priced: 1, average: 60 })
})
it('nennt die Eingabe unvollständig, wo ein älterer Lauf von Claude seinen Zwischenspeicher nicht kennt (257)', () => {
  const old: Turn = { ...turn, meter: { calls: [], models: [] } }
  expect(withIncoming(old, 10, 'Unvollständig')).toBe('10 · Unvollständig')
  expect(withIncoming({ ...old, meter: undefined }, '30', 'Unvollständig')).toBe('30 · Unvollständig')
  expect(withIncoming(turn, 10, 'Unvollständig')).toBe(10)
  // Andere Anbieter melden ihn nicht getrennt; ohne Zahl gibt es nichts einzuschränken.
  expect(withIncoming({ ...old, provider: 'codex' }, 10, 'Unvollständig')).toBe(10)
  expect(withIncoming({ ...old, inputTokens: null }, null, 'Unvollständig')).toBeNull()
})
