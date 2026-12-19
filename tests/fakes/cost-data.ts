/**
 * Bausteine für den Stoff der Ansicht „Kosten“ (kosten/06): Sessions mit
 * Verbrauch (`SessionUsage`) und ein leerer Stand (`CostData`) für die Fake-API.
 * Den vollen Stand baut `costDataOf`, wie im Hauptprozess.
 */
import type { SessionMetrics } from '../../src/shared/claude-data/session-metrics'
import type { SessionUsage } from '../../src/shared/claude-data/usage-session'
import { addBucket, noTokens, type TokenCounts, type UsageBuckets } from '../../src/shared/claude-data/usage-sums'
import type { CostData } from '../../src/shared/costs/cost-data'
import { PRICES_AS_OF } from '../../src/shared/costs/prices'
import { sid } from './session-id'

export function costMetrics(fields: Partial<SessionMetrics> = {}): SessionMetrics {
  return {
    tools: {},
    failedTools: {},
    changedFiles: [],
    outsideFiles: 0,
    prompts: 0,
    turns: 0,
    turnMs: 0,
    compactions: {},
    skills: {},
    webSearches: 0,
    webFetches: 0,
    prs: [],
    worktree: false,
    subagents: 0,
    subagentTypes: {},
    reported: { kind: 'missing' },
    ...fields
  }
}

/** Summen eines Modells je Tag: `[Tag, Eingabe, Ausgabe]`. */
export function dayBuckets(model: string, ...days: [string, number, number][]): UsageBuckets {
  const out: UsageBuckets = {}
  for (const [day, input, output] of days) {
    const tokens: TokenCounts = { ...noTokens(), input, output, cacheRead: input * 4, answers: 1 }
    addBucket(out, { model, effort: 'high', day, tokens })
  }
  return out
}

/** Eine Session mit Verbrauch; `buckets` ist die Summe aus `own` und `subagents`. */
export function sessionUsage(
  id: string,
  fields: Partial<Omit<SessionUsage, 'sessionId'>> & { own?: UsageBuckets } = {}
): SessionUsage {
  const own = fields.own ?? {}
  const subagents = fields.subagents ?? {}
  const buckets: UsageBuckets = {}
  for (const one of [own, ...Object.values(subagents)])
    for (const bucket of Object.values(one)) addBucket(buckets, bucket)
  return {
    reported: { kind: 'missing' },
    route: { provider: 'anthropic', credential: 'login' },
    transcriptMissing: false,
    metrics: costMetrics(),
    ownMetrics: costMetrics(),
    subagentMetrics: {},
    ...fields,
    sessionId: sid(id),
    own,
    subagents,
    buckets
  }
}

/** Ein Ordner ohne Sessions, wie die Fake-API ihn ohne Vorgabe meldet. */
export function emptyCostData(fields: Partial<CostData> = {}): CostData {
  return {
    revision: 1,
    root: '.scratch',
    timeZone: 'Europe/Berlin',
    today: '2026-12-19',
    book: { state: 'stored' },
    prices: { own: [], invalid: false, builtInAsOf: PRICES_AS_OF },
    sessions: [],
    assignment: {
      folder: [],
      tickets: {},
      features: {},
      epics: {},
      withoutEpic: { features: [], sessions: [] },
      types: {},
      withoutTicket: [],
      sessions: {}
    },
    names: { features: {}, tickets: {}, epics: {}, sessions: {} },
    running: [],
    ...fields
  }
}
