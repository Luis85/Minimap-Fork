import type { SessionRecord } from '../../shared/sessions/session-record'

// Wie bei den Studio-Sessions: begrenzt wird die Übersicht, niemals ein Gespräch oder die Alias-Kette.
// Alte Listeneinträge bekommen beim erneuten Einlesen kein neues Abschlussdatum.
const MAX_FINISHED = 500

export function excessSessions(rows: Iterable<SessionRecord>) {
  const candidates = Array.from(rows).filter(
    (row) => row.lifecycle === 'ended' && !row.writer && !row.observers.length && row.backend.handles.length === 1
  )
  if (candidates.length <= MAX_FINISHED) return []
  const time = (row: SessionRecord) => (row.holder === 'external' ? row.createdAt : row.updatedAt)
  candidates.sort((a, b) => time(b) - time(a) || b.seq - a.seq)
  return candidates.slice(MAX_FINISHED)
}

export function savedFence(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
}
