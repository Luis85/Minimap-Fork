/** Lokale Werkzeuganalyse in der Kostenübersicht (kosten/26), unabhängig von Tokens und Preisen. */
import { SESSION_SERVER_PREFIX } from '../../../shared/agent-api/session-server'
import type { ToolSessionStat } from '../../../shared/costs/tool-stats'
import type { ToolDetail } from '../../../shared/costs/tool-details'
import { dayReader } from '../../../shared/claude-data/usage-sums'
import type { CostContext } from './cost-totals'
import { compareText } from '../../../shared/util/compare'
import { currentLocale, m } from '../composables/use-i18n'
import { DAY_MS, lastDays } from './day-history'
import type { CostRange } from './range'
import { durationWord, formatCount } from './format'

export const TOOL_GROUPS = ['all', 'minimap', 'mcp', 'ordinary'] as const
export type ToolGroup = (typeof TOOL_GROUPS)[number]

export function toolGroup(name: string): Exclude<ToolGroup, 'all'> {
  if (name.startsWith(SESSION_SERVER_PREFIX)) return 'minimap'
  return name.startsWith('mcp__') ? 'mcp' : 'ordinary'
}

/** Nur Sitzungen mit Aufrufen im Zeitraum, auch wenn sie in der Kostenliste fehlen. */
export function toolSessions(stats: readonly ToolSessionStat[]) {
  const providers = new Map<string, string>()
  for (const stat of stats) providers.set(stat.sessionId, stat.provider)
  return Array.from(providers, ([id, provider]) => ({ id, provider }))
}

type Counts = Pick<ToolSessionStat, 'calls' | 'succeeded' | 'failed' | 'timed' | 'durationMs'>

function emptyCounts(): Counts {
  return { calls: 0, succeeded: 0, failed: 0, timed: 0, durationMs: 0 }
}

function add(target: Counts, stat: Counts): void {
  target.calls += stat.calls
  target.succeeded += stat.succeeded
  target.failed += stat.failed
  target.timed += stat.timed
  target.durationMs += stat.durationMs
}

/** Nur bekannte Ausgänge und gemessene Zeiten tragen zu den jeweiligen Mittelwerten bei. */
function row(key: string, counts: Counts) {
  const { calls, succeeded, failed, timed, durationMs } = counts
  const known = succeeded + failed
  return {
    key,
    ...counts,
    unknown: calls - known,
    failureRate: known ? failed / known : undefined,
    average: timed ? durationMs / timed : undefined
  }
}

export type ToolAnalysisRow = ReturnType<typeof row>

function grouped(stats: readonly ToolSessionStat[], by: 'name' | 'day') {
  const groups = new Map<string, Counts>()
  for (const stat of stats) {
    const counts = groups.get(stat[by]) ?? emptyCounts()
    add(counts, stat)
    groups.set(stat[by], counts)
  }
  return Array.from(groups, ([key, counts]) => row(key, counts))
}

/** Der Verlauf folgt der Werkzeugwahl; die Vergleichstabelle behält alle Werkzeuge der Gruppe. */
export function toolAnalysis(stats: readonly ToolSessionStat[], selected: string) {
  const tools = grouped(stats, 'name').sort((a, b) => b.calls - a.calls || compareText(a.key, b.key))
  const filtered = selected ? stats.filter((stat) => stat.name === selected) : stats
  const total = emptyCounts()
  for (const stat of filtered) add(total, stat)
  const days = grouped(filtered, 'day').sort((a, b) => compareText(b.key, a.key))
  return { tools, days, total: row('', total) }
}

/** Kurze Aufrufe bleiben auch unter einer Sekunde vergleichbar. */
export function toolDuration(ms: number | undefined): string {
  if (ms === undefined) return m().costs.amount.missing
  if (ms >= 60000) return durationWord(ms)
  const words = m().costs.analysis
  return ms > 0 && ms < 0.5 ? words.belowMs : words.milliseconds(formatCount(ms))
}

/** Gleiche Abstände je Kalendertag, auch bei Lücken. „Alles“ spannt nur den belegten Zeitraum auf. */
export function toolTrend(days: readonly ToolAnalysisRow[], today: string, range: CostRange) {
  const dated = days.filter((row) => row.key).reverse()
  const first = range === 'all' ? dated.at(0)?.key : lastDays(today, range).at(0)
  const last = range === 'all' ? dated.at(-1)?.key : today
  if (!first || !last || !dated.length) return undefined
  const start = Date.parse(first)
  const count = (Date.parse(last) - start) / DAY_MS + 1
  const peak = dated.reduce<number | undefined>(
    (max, row) => (row.average === undefined ? max : Math.max(max ?? 0, row.average)),
    undefined
  )
  const bars = dated.map((row) => ({
    row,
    position: ((Date.parse(row.key) - start) / DAY_MS + 0.5) / count,
    average: row.average === undefined ? undefined : peak ? row.average / peak : 0,
    rate: row.failureRate
  }))
  return { first, last, peak, bars, width: 0.72 / count }
}

interface DetailSelection {
  context: CostContext
  group: ToolGroup
  session: string
  selected: string
}

/** Dieselbe UTC-Rückfallebene wie im Tagesfilter bei einer unbekannten Zeitzone. */
function detailTime(timeZone: string) {
  const format = (zone: string) =>
    new Intl.DateTimeFormat(currentLocale(), { timeZone: zone, dateStyle: 'medium', timeStyle: 'medium' })
  try {
    return format(timeZone)
  } catch {
    return format('UTC')
  }
}

/** Die Auswahl des Tagesverlaufs gilt auch für die lokal gespeicherten Vorschauen. */
export function visibleDetails(calls: readonly ToolDetail[], { context, group, session, selected }: DetailSelection) {
  const { timeZone, names } = context.data
  const day = dayReader(timeZone)
  const format = detailTime(timeZone)
  return calls
    .filter(
      (call) =>
        (!session || call.sessionId === session) &&
        (!selected || call.name === selected) &&
        (group === 'all' || toolGroup(call.name) === group) &&
        (!context.days || context.days(day(new Date(call.at).toISOString())))
    )
    .sort((a, b) => b.at - a.at)
    .map((call) => ({
      call,
      key: JSON.stringify([call.provider, call.sessionId, call.id, call.at]),
      time: format.format(call.at),
      session: [call.provider, names.sessions[call.sessionId]?.title, call.sessionId].filter(Boolean).join(' · ')
    }))
}
