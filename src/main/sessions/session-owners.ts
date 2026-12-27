/** App und Autopilot teilen das Profil (ADR 0059). Nur das festgestellte Ende des
 * schreibenden Prozesses belegt den Abbruch eines fremden Einzelturns. */
import type { SessionRecord } from '../../shared/sessions/session-record'
import { asObject } from '../../shared/util/as-object'
import type { TurnProcess } from '../ports/session-file'

function owner(value: unknown, row: SessionRecord) {
  const pid = asObject(asObject(value)[row.place.environment])[row.id]
  if (typeof pid === 'number' && Number.isSafeInteger(pid) && pid > 0 && pid <= 0x7fffffff) return pid
}

export function runningElsewhere(value: unknown, row: SessionRecord, host?: TurnProcess) {
  if (!row.origin.singleTurn || row.lifecycle === 'ended' || !host) return false
  const pid = owner(value, row)
  // Altbestand ohne Kennung und eine inzwischen neu vergebene PID belegen kein Ende.
  return pid === undefined || !host.exited(pid)
}

/** Die alte App liest die einzelnen Zeilen streng, den Umschlag dagegen offen.
 * Nur neu angelegte Zeilen dem eigenen Prozess zuordnen. Fremde Einträge aus der gesperrten Datei übernehmen. */
export function turnOwners(
  previous: unknown,
  groups: Record<string, SessionRecord[]>,
  fresh: (row: SessionRecord) => boolean,
  host?: TurnProcess
) {
  function ownersIn(rows: SessionRecord[]) {
    const active = new Map<string, number>()
    for (const row of rows) {
      if (!row.origin.singleTurn || row.lifecycle === 'ended') continue
      const pid = owner(previous, row) ?? (fresh(row) ? host?.pid : undefined)
      if (pid) active.set(row.id, pid)
    }
    return active
  }
  const roots = new Map<string, Record<string, number>>()
  for (const [root, rows] of Object.entries(groups)) {
    const active = ownersIn(rows)
    if (active.size) roots.set(root, Object.fromEntries(active))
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
