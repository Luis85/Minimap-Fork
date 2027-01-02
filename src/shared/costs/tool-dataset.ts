/** Lokaler JSON-Export der Werkzeugauswahl. Nur benannte Messfelder verlassen die Kostenansicht. */
import { countsTotal } from '../claude-data/usage-metrics'
import { dayReader, type UsageBucket } from '../claude-data/usage-sums'
import { parsedOr } from '../util/lenient'
import {
  DEFAULT_CALL_RETENTION,
  technicalCallSchema,
  TOOL_DETAIL_RETENTION_MS,
  type ToolDetail,
  type ToolDetails
} from './tool-details'
import { safeToolName } from './tool-stats'
import { withoutUndefined } from '../util/as-object'
import { compareText } from '../util/compare'
import type { CostData } from './cost-data'
import { matchesTool, type ToolGroup } from './tool-group'

export interface ToolDatasetSelection {
  range: 7 | 30 | 'all'
  group: ToolGroup
  session: string
  selected: string
}

type DatasetSource = Pick<
  CostData,
  'today' | 'timeZone' | 'sessions' | 'toolStats' | 'toolCalls' | 'callRetentionDays' | 'spans'
>
type DayFilter = (day: string) => boolean

function firstDay(today: string, range: ToolDatasetSelection['range']): string | null {
  if (range === 'all') return null
  const date = new Date(today)
  date.setUTCDate(date.getUTCDate() - range + 1)
  return date.toISOString().slice(0, 10)
}

type Source = { provider: string; sessionId: string }

function bySession(a: Source, b: Source): number {
  return compareText(a.sessionId, b.sessionId) || compareText(a.provider, b.provider)
}

/** Seltene Gleichstände unabhängig von der Lesereihenfolge auflösen. */
function byFields(a: unknown, b: unknown): number {
  return compareText(JSON.stringify(a), JSON.stringify(b))
}

function dailyRows(data: DatasetSource, selection: ToolDatasetSelection, days: DayFilter) {
  return (data.toolStats ?? [])
    .filter((row) => days(row.day) && matchesTool(row, selection))
    .map(({ sessionId, provider, day, name, calls, succeeded, failed, timed, durationMs }) => ({
      sessionId: String(sessionId),
      provider,
      day,
      name,
      calls,
      succeeded,
      failed,
      timed,
      durationMs
    }))
    .sort((a, b) => bySession(a, b) || compareText(a.day, b.day) || compareText(a.name, b.name) || byFields(a, b))
}

/** Nur die bereits maskierten Felder, ohne aufbereitete Beschriftungen, Sessiontitel oder Lokalisierung. */
function previewRow(call: ToolDetail) {
  const {
    sessionId,
    provider,
    at,
    id,
    name,
    status,
    actor,
    input,
    result,
    catalog,
    endedAt,
    durationMs,
    durationSource,
    source,
    turn,
    model,
    wireName
  } = call
  const row: Omit<ToolDetail, 'sessionId'> & { sessionId: string } = { sessionId, provider, at, id, name, status }
  Object.assign(
    row,
    withoutUndefined({
      endedAt,
      durationMs,
      durationSource,
      source,
      turn,
      model,
      wireName,
      actor,
      input,
      result,
      catalog: catalog && { hits: [...catalog.hits], total: catalog.total }
    })
  )
  return row
}

function periodUsage(days: DayFilter, buckets: readonly UsageBucket[]) {
  return buckets
    .filter((bucket) => days(bucket.day))
    .map(({ day, model, effort, tokens }) => ({
      day,
      model: safeToolName(model),
      effort: safeToolName(effort),
      tokens: {
        input: tokens.input,
        output: tokens.output,
        cacheWrite5m: tokens.cacheWrite5m,
        cacheWrite1h: tokens.cacheWrite1h,
        cacheRead: tokens.cacheRead,
        webSearch: tokens.webSearch,
        webFetch: tokens.webFetch,
        answers: tokens.answers
      }
    }))
    .sort((a, b) => compareText(a.day, b.day) || compareText(a.model, b.model) || byFields(a, b))
}

/** Kostenbuchwerte stammen aus lokalen Claude-Transkripten. Eine ID eines anderen Anbieters genügt nicht. */
function sessionRows(data: DatasetSource, sources: readonly Source[], days: DayFilter) {
  const ids = new Set(sources.filter((row) => row.provider === 'claude').map((row) => row.sessionId))
  const local = new Map<string, CostData['sessions'][number]>(
    data.sessions.map((session) => [session.sessionId, session])
  )
  return [...ids].sort(compareText).flatMap((sessionId) => {
    const session = local.get(sessionId)
    if (!session || session.metrics.unlisted) return []
    const { runtime, modelTime, metrics } = session
    return [
      {
        sessionId,
        provider: 'claude',
        periodUsage: { own: periodUsage(days, session.own), subagents: periodUsage(days, session.subagents) },
        wholeSession: {
          runtimeMs: runtime?.ms ?? null,
          runtimeSource: runtime?.source ?? null,
          modelTimeMs: modelTime ?? null,
          turns: metrics.turns,
          turnMs: metrics.turnMs,
          compactions: countsTotal(metrics.compactions)
        }
      }
    ]
  })
}

/** Version 1. Der Aufrufer übergibt nur auf ausdrücklichen Wunsch den aktuellen lokalen Vorschau-Stand. */
export function toolDataset(data: DatasetSource, selection: ToolDatasetSelection, previews: ToolDetails | undefined) {
  const { group, session, selected, range } = selection
  const { today, timeZone } = data
  const fromDay = firstDay(today, range)
  const days: DayFilter = (day) => fromDay === null || (day >= fromDay && day <= today)
  const daily = dailyRows(data, selection, days)
  const dayOf = dayReader(timeZone)
  const technical = (data.toolCalls ?? [])
    .flatMap((call) => parsedOr(technicalCallSchema, call) ?? [])
    .filter((call) => matchesTool(call, selection) && days(dayOf(new Date(call.at).toISOString())))
    .sort((a, b) => bySession(a, b) || a.at - b.at || compareText(a.id, b.id) || byFields(a, b))
  const spans = (data.spans ?? [])
    .filter((span) => (!session || span.sessionId === session) && days(dayOf(new Date(span.startedAt).toISOString())))
    .sort((a, b) => b.startedAt - a.startedAt || compareText(a.id, b.id))
  const calls = previews?.enabled
    ? previews.calls
        .filter((call) => matchesTool(call, selection) && days(dayOf(new Date(call.at).toISOString())))
        .map(previewRow)
        .sort((a, b) => bySession(a, b) || a.at - b.at || compareText(a.id, b.id) || byFields(a, b))
    : undefined
  return {
    schema: 'minimap.tool-dataset.v1' as const,
    period: {
      range,
      today,
      timeZone,
      fromDay,
      toDay: range === 'all' ? null : today
    },
    filters: { group, session, selected },
    daily,
    calls: technical,
    searches: technical.filter(
      ({ name }) => name === 'mcp__minimap__search-catalog' || name === 'mcp__minimap__catalog-search'
    ),
    agents: technical.map(({ sessionId, provider, id, at, actor, parent, task, turn, model, usage }) => ({
      sessionId,
      provider,
      id,
      at,
      ...withoutUndefined({ actor, parent, task, turn, model, usage })
    })),
    callCoverage: {
      retentionDays: data.callRetentionDays ?? DEFAULT_CALL_RETENTION,
      timestampUnit: 'unix-ms',
      coverage: 'partial-local-sources',
      usagePer: 'distinct-provider-session-actor-turn'
    },
    spans,
    previewCoverage: {
      included: calls !== undefined,
      ...(previews?.enabled && previews.since !== undefined && { since: previews.since }),
      timestampUnit: 'unix-ms',
      retentionMs: TOOL_DETAIL_RETENTION_MS,
      maxCalls: 500,
      maxCharactersPerField: 2048,
      coverage: 'partial-since-opt-in',
      masking: 'best-effort',
      fieldsMayBeMissingOrTruncated: true
    },
    ...(calls && { previews: calls }),
    sessions: sessionRows(data, [...daily, ...technical], days)
  }
}

export type ToolDataset = ReturnType<typeof toolDataset>
