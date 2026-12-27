/**
 * Was dieses Gerät vom Backlog behält: den letzten Stand (remote-control/213), damit die Liste nach dem Neuladen sofort
 * dasteht, und wonach sie gefiltert und sortiert ist (215). Im `localStorage` neben dem Zugang; mit ihm verschwindet es.
 */
import * as v from 'valibot'
import { remotePull, remotePullList, type RemotePullList } from '../../../shared/remote/pulls'
import { lanes, noFilter, pullSorts, type PullFilter } from './pulls/pull-list'

/** `at`: wann das Gerät die Liste bekam, nach seiner eigenen Uhr. */
const keptPulls = v.object({ list: remotePullList, at: v.number() })
type KeptPulls = v.InferOutput<typeof keptPulls>

const KEY = 'minimap-pulls'

export function storedPulls(): KeptPulls | undefined {
  try {
    const read = v.safeParse(keptPulls, JSON.parse(localStorage.getItem(KEY) ?? ''))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}

export function storePulls(value: KeptPulls): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Behält der Browser nichts, beginnt die Liste nach dem Neuladen leer.
  }
}

/** Vergisst den Stand; die Wahl des Filters bleibt. */
export const forgetPulls = (): void => remove(KEY)

const FILTER = 'minimap-pull-filter'
/** Was sich nicht lesen lässt oder nicht mehr gibt, gilt wie nicht gewählt. */
const pullFilter = v.object({
  waiting: v.fallback(v.optional(v.literal(true)), undefined),
  lane: v.fallback(v.optional(v.picklist(lanes)), undefined),
  stage: v.fallback(v.optional(remotePull.entries.stage.wrapped), undefined),
  ci: v.fallback(v.optional(remotePull.entries.ci.wrapped), undefined),
  sort: v.fallback(v.picklist(pullSorts), noFilter().sort)
})

export function storedFilter(): PullFilter {
  try {
    const read = v.safeParse(pullFilter, JSON.parse(localStorage.getItem(FILTER) ?? ''))
    return read.success ? read.output : noFilter()
  } catch {
    return noFilter()
  }
}

export function storeFilter(value: PullFilter): void {
  try {
    localStorage.setItem(FILTER, JSON.stringify(value))
  } catch {
    // Behält der Browser nichts, gilt er bis zum Neuladen.
  }
}

/** Das Gerät ist abgemeldet: Vom Backlog bleibt nichts. */
export function forgetBacklog(): void {
  forgetPulls()
  remove(FILTER)
}

function remove(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Ohne Speicher gibt es auch nichts zu vergessen.
  }
}

/** Dieselbe Liste, `ms` später: Jede Dauer darin ist um so viel länger. */
export function agedPulls(list: RemotePullList, ms: number): RemotePullList {
  const later = (age: number | undefined) => (age === undefined ? undefined : age + Math.max(0, ms))
  return {
    rows: list.rows.map((row) => ({ ...row, quietMs: later(row.quietMs) })),
    branches: list.branches.map((branch) => ({ ...branch, quietMs: later(branch.quietMs) })),
    projects: list.projects.map((project) => ({
      ...project,
      syncedMs: later(project.syncedMs),
      fetchedMs: later(project.fetchedMs)
    }))
  }
}
