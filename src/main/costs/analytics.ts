/** Lokale Bereichsgrenze für analytics.read. Der Aufrufer bestimmt niemals einen Profilpfad.
 * Folgeaufrufe arbeiten auf demselben Stand, auch wenn sie selbst neue Messwerte erzeugen. */
import { createHash } from 'node:crypto'
import type { AnalyticsInput, AnalyticsPage, AnalyticsRead } from '../../shared/agent-api/operations/analytics'
import type { AbsolutePath } from '../../shared/brands'
import { dayReader } from '../../shared/claude-data/usage-sums'
import { costSessionOf, toolsOf } from '../../shared/costs/cost-data'
import { toolDataset, type ToolDataset, type ToolDatasetSelection } from '../../shared/costs/tool-dataset'
import { type TechnicalCall, TOOL_DETAIL_RETENTION_MS } from '../../shared/costs/tool-details'
import type { ToolSessionStat } from '../../shared/costs/tool-stats'
import type { CostProfile } from '../ports/cost-profile'
import type { CostBookRead } from './cost-book'

interface Parts {
  profile: Pick<CostProfile, 'recordings' | 'callRetentionDays'>
  spans?(root: AbsolutePath): ToolDataset['spans']
  calls?(root: AbsolutePath): Promise<TechnicalCall[]>
  refresh(root: AbsolutePath): Promise<Pick<CostBookRead, 'sessions' | 'timeZone'>>
  native(root: AbsolutePath, timeZone: string): ToolSessionStat[]
}

const fingerprint = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const selection = ({ group, session, selected, range }: AnalyticsInput): ToolDatasetSelection => ({
  group: group ?? 'all',
  session: session ?? '',
  selected: selected ?? '',
  range: range ?? 'all'
})
type Sample = Pick<AnalyticsPage, 'today' | 'timeZone' | 'rows' | 'since' | 'retentionDays'>
type Stand = {
  key: string
  until: number
  data: Omit<ToolDataset, 'previews'>
  hashes?: string[]
}

function sharedRows(
  profile: Parts['profile'],
  root: AbsolutePath,
  filter: ToolDatasetSelection,
  timeZone: string,
  today: string
) {
  const record = profile.recordings()[root]
  if (!record?.shared) return
  const now = Date.now()
  const calls = record.calls.filter(
    (row) => row.at >= record.since && row.at > now - TOOL_DETAIL_RETENTION_MS && row.at <= now
  )
  const data = toolDataset({ today, timeZone, sessions: [] }, filter, { enabled: true, calls, since: record.since })
  return { generation: record.generation, rows: data.previews ?? [], since: record.since }
}

function page(input: AnalyticsInput, snapshot: string, sample: Sample) {
  const offset = input.offset ?? 0
  const { timeZone, today, since, rows } = sample
  const total = rows.length
  const next = offset + (input.section === 'daily' ? 50 : 5)
  const value: AnalyticsPage = {
    timeZone,
    today,
    ...(sample.retentionDays !== undefined && { retentionDays: sample.retentionDays }),
    section: input.section,
    snapshot,
    offset,
    total,
    ...(since !== undefined && { since }),
    ...(next < total && { nextOffset: next }),
    rows: rows.slice(offset, next)
  }
  return { ok: true, value } as const
}

/** Vorschauen bleiben im Profil. Zum Wiederfinden werden nur die Fingerabdrücke der Zeilen aufbewahrt. */
function restore(stand: Stand, profile: Parts['profile'], root: AbsolutePath, filter: ToolDatasetSelection) {
  if (!stand.hashes) return
  const { timeZone, today } = stand.data.period
  const shared = sharedRows(profile, root, filter, timeZone, today)
  if (!shared) return
  const found = new Map(shared.rows.map((row) => [fingerprint([shared.generation, row]), row]))
  const rows = stand.hashes.flatMap((hash) => found.get(hash) ?? [])
  if (rows.length === stand.hashes.length) return { since: shared.since, rows }
}

async function capture(parts: Parts, root: AbsolutePath, filter: ToolDatasetSelection, key: string): Promise<Stand> {
  const { sessions, timeZone } = await parts.refresh(root)
  const toolCalls = (await parts.calls?.(root)) ?? []
  const callRetentionDays = parts.profile.callRetentionDays(root)
  const today = dayReader(timeZone)(new Date().toISOString())
  const toolStats = toolsOf({ usage: sessions, nativeTools: parts.native(root, timeZone) })
  const data = toolDataset(
    {
      today,
      timeZone,
      toolStats,
      spans: parts.spans?.(root) ?? [],
      toolCalls,
      callRetentionDays,
      sessions: sessions.map(costSessionOf)
    },
    filter,
    undefined
  )
  const shared = sharedRows(parts.profile, root, filter, timeZone, today)
  return {
    key,
    data,
    until: Date.now() + 300000,
    ...(shared && { hashes: shared.rows.map((row) => fingerprint([shared.generation, row])) })
  }
}

function related(calls: TechnicalCall[], id: string) {
  const seed = calls.find((row) => row.id === id)
  if (!seed) return []
  return calls.filter(
    (row) =>
      row.id === id ||
      (row.provider === seed.provider &&
        ((seed.turn && row.sessionId === seed.sessionId && row.actor === seed.actor && row.turn === seed.turn) ||
          (seed.task && row.task === seed.task)))
  )
}

/** Ein Dienst je Profil. Alle Abschnitte einer Auswahl teilen einen begrenzten Lesestand. */
export function createAnalyticsRead(parts: Parts): AnalyticsRead {
  const stands = new Map<string, Stand>()
  return async (root, input) => {
    const now = Date.now()
    for (const [id, stand] of stands) if (stand.until <= now) stands.delete(id)
    const filter = selection(input)
    const key = fingerprint([root, filter])
    if (input.section === 'previews' && !parts.profile.recordings()[root]?.shared)
      return { reason: 'previews-not-shared' }
    if (input.offset && !input.snapshot) return { reason: 'stale-snapshot' }
    const stand = input.snapshot ? stands.get(input.snapshot) : await capture(parts, root, filter, key)
    if (!stand || stand.key !== key) return { reason: 'stale-snapshot' }
    if (stand.data.callCoverage.retentionDays !== parts.profile.callRetentionDays(root))
      return { reason: 'stale-snapshot' }
    const snapshot = input.snapshot ?? remember(stands, stand)
    return readStand(parts, root, input, stand, snapshot, filter)
  }
}

function remember(stands: Map<string, Stand>, stand: Stand) {
  const snapshot = fingerprint([stand.key, stand.data, stand.hashes])
  stands.delete(snapshot)
  if (stands.size >= 8) stands.delete(stands.keys().next().value ?? '')
  stands.set(snapshot, stand)
  return snapshot
}

function readStand(
  parts: Parts,
  root: AbsolutePath,
  input: Parameters<AnalyticsRead>[1],
  stand: Stand,
  snapshot: string,
  filter: ToolDatasetSelection
): Awaited<ReturnType<AnalyticsRead>> {
  const { today, timeZone } = stand.data.period
  if (input.section === 'previews') {
    if (!parts.profile.recordings()[root]?.shared) return { reason: 'previews-not-shared' }
    const restored = restore(stand, parts.profile, root, filter)
    if (!restored) return { reason: 'stale-snapshot' }
    return page(input, snapshot, { today, timeZone, ...restored })
  }
  const rows = input.searchId
    ? stand.data.searches.filter((call) => call.id === input.searchId)
    : input.trace
      ? related(stand.data.calls, input.trace)
      : stand.data[input.section]
  return page(input, snapshot, { today, timeZone, rows, retentionDays: stand.data.callCoverage.retentionDays })
}
