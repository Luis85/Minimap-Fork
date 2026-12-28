/**
 * Die Zeilen des Session-Registers in seiner Datei (sessions/102): lesen und eigene Änderungen eintragen, ohne etwas zu
 * verlieren, das diese Fassung nicht kennt.
 */
import type { SessionId } from '../../shared/brands'
import { readSessionRecord, withUnknown, type SessionRecord } from '../../shared/sessions/session-record'
import { asObject } from '../../shared/util/as-object'
import { recordedState } from './session-owners'
import { excessSessions } from './session-retention'
import { standInOf } from './unread-records'

/** Die Zeilen eines Ordners in der Datei: gelesen, jeweils mit der Zeile selbst, und die unlesbaren. */
export interface StoredRows {
  known: Map<SessionId, { raw: unknown; row: SessionRecord }>
  unread: { raw: unknown; standIn: SessionRecord | undefined }[]
}

export function storedRows(root: string, items: readonly unknown[]): StoredRows {
  const rows: StoredRows = { known: new Map(), unread: [] }
  for (const raw of items) {
    const row = readSessionRecord(raw)
    if (row) rows.known.set(row.id, { raw, row })
    else rows.unread.push({ raw, standIn: standInOf(root, raw) })
  }
  return rows
}

/** Was das Register im Speicher weiß. */
interface Own {
  records: ReadonlyMap<SessionId, SessionRecord>
  /** Seit dem letzten Speichern geändert. */
  dirty: Iterable<SessionId>
  /** Stand schon in der Datei: Fehlt die Zeile dort jetzt, bleibt sie entfernt. */
  stored: ReadonlySet<SessionId>
  /** Kennungen gelöschter Sessions; ihre unlesbaren Zeilen gehen. */
  deleted: ReadonlySet<SessionId>
  recover(row: SessionRecord): SessionRecord
}

function readGroups(previous: unknown, { deleted, recover }: Own) {
  const groups = new Map<string, StoredRows>()
  /** Umgebungen, deren Zeilen in unbekannter Form stehen. */
  const other: Record<string, unknown> = {}
  for (const [path, items] of Object.entries(asObject(previous))) {
    if (!Array.isArray(items)) {
      other[path] = items
      continue
    }
    const group = storedRows(path, items)
    group.unread = group.unread.filter(({ standIn }) => !standIn?.backend.handles.some((id) => deleted.has(id)))
    for (const item of group.known.values()) item.row = recover(item.row)
    groups.set(path, group)
  }
  return { groups, other }
}

/** Gibt die Sessions zurück, deren Zeile diese Fassung selbst nicht lesen könnte: Sie kämen als unklar wieder und blieben gesperrt. */
function enterOwn(groups: Map<string, StoredRows>, taken: ReadonlySet<SessionId>, own: Own): SessionId[] {
  const refused: SessionId[] = []
  for (const id of own.dirty) {
    const row = readSessionRecord(own.records.get(id))
    if (!row && own.records.has(id)) refused.push(id)
    // Die unlesbare Zeile gilt; eine zweite zur selben Session machte sie wieder frei.
    if (!row || row.backend.handles.some((handle) => taken.has(handle))) continue
    const path = row.place.environment
    const group = groups.get(path) ?? { known: new Map(), unread: [] }
    const existing = group.known.get(id)
    if (!existing && own.stored.has(id)) continue
    group.known.set(id, { raw: existing?.raw, row: recordedState(existing?.row, row) })
    groups.set(path, group)
  }
  return refused
}

/** Nur eigene Änderungen unter der Profilsperre eintragen. Entfernte Ordner bleiben entfernt, Unbekanntes bleibt stehen. */
export function mergeRows(previous: unknown, own: Own) {
  const { groups, other } = readGroups(previous, own)
  const standIns = Array.from(groups.values()).flatMap(({ unread }) => unread.flatMap(({ standIn }) => standIn ?? []))
  const refused = enterOwn(groups, new Set(standIns.flatMap(({ backend }) => backend.handles)), own)
  const removed = excessSessions(
    Array.from(groups.values()).flatMap(({ known }) => Array.from(known.values(), ({ row }) => row))
  )
  for (const row of removed) groups.get(row.place.environment)?.known.delete(row.id)
  const byEnvironment: Record<string, unknown> = { ...other }
  for (const [path, { known, unread }] of groups) {
    if (known.size + unread.length === 0) groups.delete(path)
    else
      byEnvironment[path] = [
        ...Array.from(known.values(), ({ raw, row }) => withUnknown(raw, row)),
        ...unread.map(({ raw }) => raw)
      ]
  }
  return { byEnvironment, groups, standIns, removed, refused }
}
