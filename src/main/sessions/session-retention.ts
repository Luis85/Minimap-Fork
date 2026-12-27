import type { SessionRecord } from '../../shared/sessions/session-record'

// Wie bei den Studio-Sessions: begrenzt wird die Übersicht, niemals ein Gespräch oder die Alias-Kette.
// Alte Listeneinträge bekommen beim erneuten Einlesen kein neues Abschlussdatum.
const MAX_FINISHED = 500

const time = (row: SessionRecord) => (row.holder === 'external' ? row.createdAt : row.updatedAt)
function finished(rows: Iterable<SessionRecord>) {
  const candidates = Array.from(rows).filter(
    (row) => row.lifecycle === 'ended' && !row.writer && !row.observers.length && row.backend.handles.length === 1
  )
  return candidates.sort((a, b) => time(b) - time(a) || b.seq - a.seq)
}

export function excessSessions(rows: Iterable<SessionRecord>) {
  return finished(rows).slice(MAX_FINISHED)
}

export function retentionFloor(rows: Iterable<SessionRecord>) {
  const oldest = finished(rows)[MAX_FINISHED - 1]
  return oldest ? time(oldest) : -1
}

export function savedFence(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
}
