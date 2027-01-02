import * as v from 'valibot'
import { modelSpend, type CachedTokens, type RunMeter } from '../../../shared/sessions/native-meter'
import { identifier } from '../../../shared/sessions/native-values'
const start = v.object({ model: identifier })
const report = v.object({ modelUsage: v.record(v.string(), v.unknown()) })
const charge = v.object({ costUSD: v.number() })
const tokens = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const cache = v.object({
  usage: v.object({
    cache_read_input_tokens: v.nullish(tokens),
    cache_creation_input_tokens: v.nullish(tokens),
    cache_creation: v.fallback(v.nullish(v.object({ ephemeral_1h_input_tokens: v.nullish(tokens) })), undefined)
  })
})
/** Ohne eine der beiden Angaben ist der Anteil unbekannt, nicht 0. */
function cached(data: unknown): CachedTokens | undefined {
  const parsed = v.safeParse(cache, data)
  if (!parsed.success) return undefined
  const { cache_read_input_tokens: read, cache_creation_input_tokens: written, cache_creation } = parsed.output.usage
  if (read == null && written == null) return undefined
  const long = cache_creation?.ephemeral_1h_input_tokens
  return { read: read ?? 0, written: written ?? 0, ...(long != null && { long }) }
}
function models(data: unknown) {
  const parsed = v.safeParse(report, data)
  if (!parsed.success) return []
  return Object.entries(parsed.output.modelUsage)
    .slice(0, 64)
    .flatMap(([model, raw]) => {
      if (!v.is(charge, raw)) return []
      const value = v.safeParse(modelSpend, { model, costUSD: raw.costUSD })
      return value.success ? [value.output] : []
    })
}
/** Nur explizite Anfangs- und Endsignale des Hauptaufrufs, ohne Nachrichteninhalt. */
export function createMeter() {
  const calls: RunMeter['calls'] = []
  let current: { model: string; at: number } | undefined
  return {
    observe(type: string, data: unknown) {
      if (type === 'message_start') {
        current = v.is(start, data) ? { model: data.model, at: Date.now() } : undefined
      }
      if (type === 'message_stop' && current) {
        if (calls.length < 150) calls.push({ ...current, duration: Math.max(0, Date.now() - current.at) })
        current = undefined
      }
    },
    report(data: unknown): RunMeter {
      const stored = cached(data)
      return { ...(stored && { cached: stored }), calls, models: models(data) }
    }
  }
}
