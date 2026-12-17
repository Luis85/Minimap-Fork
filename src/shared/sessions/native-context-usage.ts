import * as v from 'valibot'
import { identifier, sequence as count } from './native-values'

const capacity = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
/** Direkt vom Anbieter gemeldet oder aus seinen Teilwerten berechnet (D40). */
export const contextOrigin = v.picklist(['reported', 'estimated'])
export const contextParts = ['instructions', 'skills', 'files', 'conversation'] as const
export type ContextPart = (typeof contextParts)[number]
// Anteile nur, wenn der Anbieter sie selbst aufschlüsselt; fehlende bleiben unbekannt.
const parts = v.strictObject({
  instructions: v.optional(count),
  skills: v.optional(count),
  files: v.optional(count),
  conversation: v.optional(count)
})
/** Eine Messung, wie der Adapter sie meldet: Belegung und Grenze desselben Modellaufrufs. */
export const contextReading = v.strictObject({
  used: count,
  limit: capacity,
  origin: contextOrigin,
  parts: v.optional(parts)
})
export type ContextReading = v.InferOutput<typeof contextReading>

/**
 * Der gehaltene Stand: Modell aus dem Lauf, `current` nur bis zu Wiederanbindung,
 * Neustart oder Ende. Ein Stand vor M15 hat nur Belegung und Grenze und liest sich
 * ohne Umwandlung als zuletzt bekannt ohne Herkunft und Modell.
 */
export const contextUsage = v.strictObject({
  used: count,
  limit: capacity,
  origin: v.optional(contextOrigin),
  parts: v.optional(parts),
  model: v.optional(identifier),
  current: v.optional(v.boolean())
})
export type ContextUsage = v.InferOutput<typeof contextUsage>

export function lastKnown(usage: ContextUsage | undefined): ContextUsage | undefined {
  return usage && { ...usage, current: false }
}

interface Run {
  phase: string
  config?: { model: string }
  lastRun: { config: { model: string } } | null
}
/** Im Lauf gilt dessen Modell, sonst das des Entwurfs: ein Wechsel entwertet die Messung. */
export function selectedModel(snapshot: Run, draftModel: string | undefined) {
  if (snapshot.phase === 'active' && snapshot.config) return snapshot.config.model
  return draftModel ?? snapshot.lastRun?.config.model
}

export type ContextState = 'reported' | 'estimated' | 'last-known' | 'unknown'
export const contextThresholds = [70, 85, 95] as const
export interface ContextView {
  state: ContextState
  used?: number
  limit?: number
  /** Nur bei aktueller Messung des gewählten Modells. */
  fraction?: number
  free?: number
  /** 0 ohne Hinweis, 1 dezent, 2 Übergabe anbieten, 3 deutlich warnen. */
  level: 0 | 1 | 2 | 3
  parts: Record<ContextPart, number | undefined>
}

function partsOf(usage: ContextUsage | undefined) {
  return Object.fromEntries(contextParts.map((part) => [part, usage?.parts?.[part]])) as ContextView['parts']
}

/**
 * Was die Anzeige zeigen darf. Prozent, freie Kapazität und Hinweise nur, wenn die
 * Messung aktuell ist und zum gewählten Modell gehört; eine Messung eines anderen
 * Modells ist entwertet. Hinweise lösen nichts aus und sperren nichts.
 */
export function contextView(
  usage: ContextUsage | undefined,
  model: string | undefined,
  thresholds: readonly number[] = contextThresholds
): ContextView {
  const unknown: ContextView = { state: 'unknown', level: 0, parts: partsOf(undefined) }
  if (!usage || (usage.model && model && usage.model !== model)) return unknown
  const { used, limit } = usage
  if (!usage.current || !usage.origin || !usage.model || !model)
    return { state: 'last-known', used, limit, level: 0, parts: partsOf(usage) }
  const fraction = used / limit
  const level = thresholds.filter((value) => value * limit <= used * 100).length
  return {
    state: usage.origin,
    used,
    limit,
    fraction,
    free: Math.max(0, limit - used),
    level: Math.min(level, 3) as ContextView['level'],
    parts: partsOf(usage)
  }
}
