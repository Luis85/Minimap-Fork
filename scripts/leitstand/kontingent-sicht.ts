/**
 * Kontingent und Kosten, wie Seite, PDF und Text sie zeigen: einmal gerechnet, für alle dieselben Zahlen und Sätze. Hängt
 * nur an der Laufdatei und der übergebenen Zeit.
 */
import type { Cost } from './kontingent.ts'
import { accountNote, costSentence, costsUntil, quotaBrief, quotaTexts, stuckSentences } from './kontingent-text.ts'
import { quotaForecast, type QuotaState } from './prognose.ts'
import type { Run } from './schema.ts'

/** Was der Balken eines Fensters zeigt, in Prozent; ohne `from` und `to` gibt es keine Prognose. */
export interface QuotaBar {
  used: number
  from?: number
  to?: number
  /** Die letzte Messung ist veraltet; der Balken zeigt dann nur, wie es war. */
  old: boolean
}

function barOf({ used, forecast }: QuotaState): QuotaBar {
  if ('reason' in forecast) return { used, old: forecast.reason === 'stale' || forecast.reason === 'expired' }
  return { used, old: false, ...('atReset' in forecast && forecast.atReset) }
}

/** Die Summen je Fachbereich, in Cent gerechnet; Sitzungen ohne Fachbereich stehen unter `''`. */
export function costsByDepartment(costs: readonly Cost[]): Map<string, { usd: number; sessions: number }> {
  const sums = new Map<string, { cents: number; sessions: number }>()
  for (const { department, usd } of costs) {
    const { cents, sessions } = sums.get(department ?? '') ?? { cents: 0, sessions: 0 }
    sums.set(department ?? '', { cents: cents + Math.round(usd * 100), sessions: sessions + 1 })
  }
  return new Map([...sums].map(([id, { cents, sessions }]) => [id, { usd: cents / 100, sessions }]))
}

/** Die gemessenen Kosten bis `now`; ohne Messung gilt, was von Hand in der Laufdatei steht. */
function costView({ quota, cost }: Run, now: number) {
  const costs = quota?.costs ?? []
  const measured = costsUntil(costs, now)
  if (!measured) return { cost: cost && { usd: cost.usd, note: cost.note }, sentence: undefined }
  return { cost: { usd: measured.usd, sessions: measured.count }, sentence: costSentence(costs, now) }
}

export function quotaView(run: Run, now: number, tickets: { total: number; built: number }) {
  const states = quotaForecast(run.quota ?? { measurements: [] }, {
    now,
    built: Object.values(run.builtAt ?? {}),
    ...(tickets.total && { open: tickets.total - tickets.built })
  })
  // Hat `zaehlen` noch keine Zeiten eingetragen, hieße „bisher sind es 0“, dass nichts gebaut wurde.
  const timed = !tickets.built || Object.keys(run.builtAt ?? {}).length > 0
  const known = (state: QuotaState): boolean => timed || !('reason' in state.reach)
  return {
    windows: states.map((state) => {
      const { reach, need, ...texts } = quotaTexts(state, now)
      return { ...texts, ...(reach && known(state) && { reach }), ...(need && { need }), bar: barOf(state) }
    }),
    brief: quotaBrief(states, now),
    stuck: { page: stuckSentences(states, now, 'du'), print: stuckSentences(states, now, 'neutral') },
    note: { page: accountNote('du'), print: accountNote('neutral') },
    ...costView(run, now)
  }
}
export type QuotaView = ReturnType<typeof quotaView>
