/**
 * Der letzte Stand des Backlogs auf diesem Gerät (remote-control/213), damit die Liste nach dem Neuladen sofort dasteht.
 * Im `localStorage` neben dem Zugang; mit ihm verschwindet er.
 */
import * as v from 'valibot'
import { remotePullList, type RemotePullList } from '../../../shared/remote/pulls'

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

export function forgetPulls(): void {
  try {
    localStorage.removeItem(KEY)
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
