import * as v from 'valibot'
import { identifier, sequence } from './native-values'
const amount = v.pipe(v.number(), v.minValue(0), v.maxValue(Number.MAX_VALUE))
export const modelSpend = v.object({ model: identifier, costUSD: amount })
const modelCall = v.object({ model: identifier, at: sequence, duration: sequence })
/**
 * Eingehende Token, die `inputTokens` nicht enthält, weil der Anbieter sie getrennt meldet (remote-control/257): aus dem
 * Zwischenspeicher gelesen und hineingeschrieben. `long`: der Teil von `written`, der eine Stunde hält und mehr kostet.
 */
const cachedTokens = v.object({ read: sequence, written: sequence, long: v.optional(sequence) })
export type CachedTokens = v.InferOutput<typeof cachedTokens>
/**
 * Messwerte eines Laufs, gespeichert am Ereignis `usage`. Neue Angaben gehören hierher und nicht an das Ereignis: Dieses
 * Schema überliest, was es nicht kennt; eine ältere App-Fassung liest den Verlauf darum weiter.
 */
export const runMeter = v.object({
  cached: v.optional(cachedTokens),
  calls: v.pipe(v.array(modelCall), v.maxLength(150)),
  models: v.pipe(v.array(modelSpend), v.maxLength(64))
})
export type RunMeter = v.InferOutput<typeof runMeter>

/** Alle eingehenden Token eines Laufs, samt denen aus dem Zwischenspeicher, soweit der Anbieter sie getrennt meldet. */
export function incomingTokens({ inputTokens, meter }: { inputTokens: number; meter?: RunMeter | undefined }): number {
  return inputTokens + (meter?.cached?.read ?? 0) + (meter?.cached?.written ?? 0)
}
