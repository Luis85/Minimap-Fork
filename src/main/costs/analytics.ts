/** Lokale Bereichsgrenze für analytics.read. Der Aufrufer bestimmt niemals einen Profilpfad.
 * Folgeaufrufe arbeiten auf demselben Stand, auch wenn sie selbst neue Messwerte erzeugen. */
import { createHash } from 'node:crypto'
import type { AnalyticsInput, AnalyticsPage, AnalyticsRead } from '../../shared/agent-api/operations/analytics'
import type { AbsolutePath } from '../../shared/brands'
import { dayReader } from '../../shared/claude-data/usage-sums'
import { costSessionOf, toolsOf } from '../../shared/costs/cost-data'
import { toolDataset, type ToolDatasetSelection } from '../../shared/costs/tool-dataset'
import { TOOL_DETAIL_RETENTION_MS } from '../../shared/costs/tool-details'
import type { ToolSessionStat } from '../../shared/costs/tool-stats'
import type { CostProfile } from '../ports/cost-profile'
import type { CostBookRead } from './cost-book'

interface Parts {
  profile: Pick<CostProfile, 'recordings'>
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
type Sample = Pick<AnalyticsPage, 'today' | 'timeZone' | 'rows' | 'since'>
type Stand = { key: string; until: number; sample: Sample; hashes?: string[] }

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
  if (!stand.hashes) return stand.sample
  const { timeZone, today } = stand.sample
  const shared = sharedRows(profile, root, filter, timeZone, today)
  if (!shared) return
  const found = new Map(shared.rows.map((row) => [fingerprint([shared.generation, row]), row]))
  const rows = stand.hashes.flatMap((hash) => found.get(hash) ?? [])
  if (rows.length !== stand.hashes.length) return
  return { ...stand.sample, rows }
}

async function sampleOf(parts: Parts, root: AbsolutePath, input: AnalyticsInput, filter: ToolDatasetSelection) {
  const { sessions, timeZone } = await parts.refresh(root)
  const today = dayReader(timeZone)(new Date().toISOString())
  if (input.section === 'previews') {
    const shared = sharedRows(parts.profile, root, filter, timeZone, today)
    if (!shared) return
    return {
      sample: { today, timeZone, since: shared.since, rows: shared.rows },
      hashes: shared.rows.map((row) => fingerprint([shared.generation, row]))
    }
  }
  const toolStats = toolsOf({ usage: sessions, nativeTools: parts.native(root, timeZone) })
  const data = toolDataset({ today, timeZone, toolStats, sessions: sessions.map(costSessionOf) }, filter, undefined)
  return { sample: { today, timeZone, rows: data[input.section] } }
}

function remember(stands: Map<string, Stand>, key: string, result: { sample: Sample; hashes?: string[] }, now: number) {
  const snapshot = fingerprint([key, result.sample, result.hashes])
  const sample = result.hashes ? { ...result.sample, rows: [] } : result.sample
  if (stands.size >= 8) stands.delete(stands.keys().next().value ?? '')
  stands.set(snapshot, { key, sample, until: now + 300000, ...(result.hashes && { hashes: result.hashes }) })
  return snapshot
}

export function createAnalyticsRead(parts: Parts): AnalyticsRead {
  const stands = new Map<string, Stand>()
  return async (root, input) => {
    const now = Date.now()
    for (const [id, stand] of stands) if (stand.until <= now) stands.delete(id)
    const filter = selection(input)
    const key = fingerprint([root, input.section, filter])
    if (input.section === 'previews' && !parts.profile.recordings()[root]?.shared)
      return { reason: 'previews-not-shared' }
    if (input.snapshot) {
      const stand = stands.get(input.snapshot)
      const sample = stand?.key === key ? restore(stand, parts.profile, root, filter) : undefined
      return sample ? page(input, input.snapshot, sample) : { reason: 'stale-snapshot' }
    }
    if (input.offset) return { reason: 'stale-snapshot' }
    const result = await sampleOf(parts, root, input, filter)
    if (!result) return { reason: 'previews-not-shared' }
    const snapshot = remember(stands, key, result, now)
    return page(input, snapshot, result.sample)
  }
}
