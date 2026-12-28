/** App und Autopilot teilen das Profil (ADR 0059). Nur das festgestellte Ende des
 * schreibenden Prozesses belegt den Abbruch eines fremden Einzelturns. */
import type { SessionRecord } from '../../shared/sessions/session-record'
import { asObject } from '../../shared/util/as-object'
import type { TurnProcess } from '../ports/session-file'

interface Start {
  startedAt: number
  stamp?: string | undefined
}

function owner(value: unknown, row: SessionRecord) {
  const group = asObject(asObject(value)[row.place.environment])
  const pid = group[row.id]
  if (typeof pid !== 'number' || !Number.isSafeInteger(pid) || pid <= 0 || pid > 0x7fffffff) return
  const { startedAt, stamp } = asObject(asObject(group['starts'])[row.id])
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt) || startedAt <= 0) return { pid }
  return { pid, start: { startedAt, stamp: typeof stamp === 'string' && stamp ? stamp : undefined } }
}

export function runningElsewhere(value: unknown, row: SessionRecord, host?: TurnProcess) {
  if (!row.origin.singleTurn || row.lifecycle === 'ended' || !host) return false
  const previous = owner(value, row)
  if (!previous) return true
  const { pid, start } = previous
  // Die eigene PID kann nur einem anderen Register dieses Starts oder einem Vorgänger gehören.
  if (pid === host.pid) return start?.startedAt === host.startedAt
  if (host.exited(pid)) return false
  const stamp = start?.stamp && host.startOf?.(pid)
  return stamp === undefined || stamp === start?.stamp
}

/** Alte Leser finden die PID weiterhin unmittelbar unter der Session-ID. Die ergänzenden Startzeiten
 * verschwinden beim Entfernen eines Ordners mit dessen Zuordnungen. Fremde Stände nie neu datieren. */
export function turnOwners(
  previous: unknown,
  groups: Record<string, SessionRecord[]>,
  fresh: (row: SessionRecord) => boolean,
  host?: TurnProcess
) {
  const own = host && { pid: host.pid, start: { startedAt: host.startedAt, stamp: host.startOf?.(host.pid) } }
  function ownersIn(rows: SessionRecord[]) {
    const active = new Map<string, number>()
    const starts = new Map<string, Start>()
    for (const row of rows) {
      if (!row.origin.singleTurn || row.lifecycle === 'ended') continue
      const found = owner(previous, row) ?? (fresh(row) ? own : undefined)
      if (!found) continue
      active.set(row.id, found.pid)
      if (found.start) starts.set(row.id, found.start)
    }
    if (active.size)
      return { ...Object.fromEntries(active), ...(starts.size && { starts: Object.fromEntries(starts) }) }
  }
  const roots = new Map<string, NonNullable<ReturnType<typeof ownersIn>>>()
  for (const [root, rows] of Object.entries(groups)) {
    const active = ownersIn(rows)
    if (active) roots.set(root, active)
  }
  return Object.fromEntries(roots)
}

/** Eine höhere lokale Folge kann bloß einen neuen Titel bezeichnen. Ein Einzelturn
 * kann im Gegensatz zum Gespräch nie wieder aufgenommen werden. */
export function recordedState(existing: SessionRecord | undefined, row: SessionRecord) {
  if (!existing) return row
  if (existing.fence > row.fence) return existing
  if (existing.origin.singleTurn && row.origin.singleTurn) {
    if (existing.lifecycle === 'ended' && row.lifecycle !== 'ended') return existing
    if (existing.lifecycle !== 'ended' && row.lifecycle === 'ended' && existing.seq >= row.seq)
      return { ...row, seq: existing.seq, title: existing.title }
  }
  return existing.seq > row.seq ? existing : row
}
