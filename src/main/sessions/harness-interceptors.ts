/** E26, E42, E153, E355. Eingriffe im Hauptprozess, ausschließlich aus Daten. Kein Interzeptor erhält einen Anbieter. */
import { readablePatterns, redact } from './harness-redaction'
import { dimensions, stricterLimits, type RunLimits, type HarnessRules } from '../../shared/sessions/harness-rules'
export { redact, redactionStream } from './harness-redaction'
export { stricterLimits, type RunLimits, type HarnessRules } from '../../shared/sessions/harness-rules'

export type LimitKind = (typeof dimensions)[number][1]
export type HarnessRefusal = (typeof dimensions)[number][2] | 'redaction-unavailable'
export type Intervention = 'redacted' | 'tightened' | 'steered' | 'resolved' | 'answered' | 'queued' | 'stop-suggested'

/** Nur gemessene Werte vergleichen. Die Zusage, die Grenze einzuhalten, prüft beforePrompt vor der Übergabe. */
export function reachedLimit(limits: RunLimits, usage: RunLimits): LimitKind | undefined {
  for (const [field, kind] of dimensions) {
    const limit = limits[field]
    const used = usage[field]
    if (used !== undefined && limit !== undefined && used >= limit) return kind
  }
}

/** Eine nachträgliche Kostenschätzung ist keine Zusage des Backends, bei einem bestimmten Betrag anzuhalten. */
function refusal(limits: RunLimits, supported: readonly LimitKind[]): HarnessRefusal | undefined {
  for (const [field, kind, reason] of dimensions) {
    const limit = limits[field]
    if (limit === undefined) continue
    if (!supported.includes(kind) || !Number.isFinite(limit) || limit <= 0) return reason
    if (kind !== 'cost' && !Number.isSafeInteger(limit)) return reason
  }
}

interface PromptInput {
  /** Bei steer bereits die neue Nachricht des Nutzers. */
  readonly prompt: string
  readonly user?: { readonly action?: 'steer' | 'send'; readonly limits?: RunLimits }
  readonly ownAgent?: boolean
  readonly brain?: 'answer' | 'queue' | 'suggest-stop'
}

type PromptDecision = { interventions: Intervention[] } & (
  | { reason: HarnessRefusal }
  | { prompt: string; limits: RunLimits; action: 'send' | 'answer' | 'queue' }
)

/** Die App setzt die Schranken. Innerhalb der Schranken hat die Person Vorrang vor dem eigenen Mini-Brain. */
export function beforePrompt(rules: HarnessRules, supported: readonly LimitKind[], input: PromptInput): PromptDecision {
  const interventions: Intervention[] = []
  if (!readablePatterns(rules.patterns)) return { reason: 'redaction-unavailable', interventions }
  const limits = stricterLimits(rules.limits, input.user?.limits ?? {})
  const reason = refusal(limits, supported)
  if (reason) return { reason, interventions }

  const prompt = redact(input.prompt, rules.patterns)
  if (prompt !== input.prompt) interventions.push('redacted')
  if (dimensions.some(([field]) => limits[field] !== rules.limits[field])) interventions.push('tightened')
  const decision = { prompt, limits, interventions }
  if (input.user?.action === 'steer') interventions.push('steered')
  if (input.user?.action || !input.ownAgent) return { ...decision, action: 'send' }
  if (input.brain === 'answer' || input.brain === 'queue') {
    interventions.push(input.brain === 'answer' ? 'answered' : 'queued')
    return { ...decision, action: input.brain }
  }
  if (input.brain === 'suggest-stop') interventions.push('stop-suggested')
  return { ...decision, action: 'send' }
}

/** Nur die Person antwortet. Das bestehende Rechteprofil ist die Obergrenze. */
export function atApproval(permitted: boolean, user?: 'allow' | 'deny') {
  const interventions: Intervention[] = []
  if (user) interventions.push('resolved')
  return { decision: permitted ? (user ?? 'ask') : 'deny', interventions } as const
}

/** Das Original bleibt unverändert. Nur die beiden Kopien für die Auswertung verlassen diesen Weg geschwärzt. */
export function afterTurn(output: string, patterns: HarnessRules['patterns']) {
  const journal = redact(output, patterns)
  const interventions: Intervention[] = journal === output ? [] : ['redacted']
  return { output, journal, log: journal, interventions }
}
