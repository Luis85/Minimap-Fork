/** Was ein Chat und jeder seiner Läufe gekostet hat, je nachdem, wie der Anbieter zählt (remote-control/229). */
import { describe, expect, it } from 'vitest'
import { chatCost, runCosts } from '@src/shared/sessions/native-cost'
import type { NativeEvent } from '@src/shared/sessions/native-session'

/** Ein Lauf mit seiner Meldung; ohne Betrag endete er ohne eine. */
const run = (costUSD?: number, models: Record<string, number> = {}): { events: NativeEvent[] } => ({
  events:
    costUSD === undefined
      ? []
      : [
          {
            ...{ kind: 'usage', runId: 'r', sessionId: 's', sequence: 1, inputTokens: 1, outputTokens: 1, costUSD },
            meter: { calls: [], models: Object.entries(models).map(([model, usd]) => ({ model, costUSD: usd })) }
          } as unknown as NativeEvent
        ]
})
const costs = (provider: string, values: readonly (number | undefined)[]) =>
  runCosts(
    provider,
    values.map((value) => run(value))
  ).map((one) => one.costUSD)

describe.each(['claude', 'claude:0b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'])(
  '%s meldet die Summe der Session',
  (claude) => {
    it('der Chat kostet den letzten Stand, nicht die Summe der Zwischenstände', () => {
      expect(chatCost(claude, [run(0.17), run(0.21), run(0.9)])).toBe(0.9)
      expect(costs(claude, [0.17, 0.21, 0.9])).toEqual([0.17, 0.04, 0.69])
    })

    it('beginnt die Zählung neu, zählen beide Abschnitte', () => {
      expect(chatCost(claude, [run(0.5), run(2), run(0.25), run(1)])).toBe(3)
      expect(costs(claude, [0.5, 2, 0.25, 1])).toEqual([0.5, 1.5, 0.25, 0.75])
    })

    it('ein Lauf ohne Meldung bleibt unbekannt; ohne eine einzige ist es die Summe auch', () => {
      expect(chatCost(claude, [run(0.5), run(), run(0.75)])).toBe(0.75)
      expect(costs(claude, [0.5, undefined, 0.75])).toEqual([0.5, undefined, 0.25])
      expect(chatCost(claude, [run(), run()])).toBeUndefined()
    })

    it('je Modell gilt dasselbe', () => {
      const turns = [run(0.5, { a: 0.5 }), run(2, { a: 0.75, b: 1.25 }), run(0.25, { a: 0.25 })]
      expect(runCosts(claude, turns).map((one) => one.models)).toEqual([
        [{ model: 'a', costUSD: 0.5 }],
        [
          { model: 'a', costUSD: 0.25 },
          { model: 'b', costUSD: 1.25 }
        ],
        [{ model: 'a', costUSD: 0.25 }]
      ])
    })
  }
)

it.each(['codex', 'gemini', 'ollama', 'test'])('%s meldete je Lauf und wird addiert', (provider) => {
  expect(chatCost(provider, [run(0.25), run(0.5), run(0.5)])).toBe(1.25)
  expect(costs(provider, [0.25, 0.5, 0.5])).toEqual([0.25, 0.5, 0.5])
})
