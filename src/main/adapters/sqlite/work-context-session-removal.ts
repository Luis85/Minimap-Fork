/**
 * Was der Bestand der Arbeitsstände zu gelöschten Sessions hält (remote-control/382): Beziehungen, Quellen, Übergaben und
 * offene Vorschläge gehen, Freigaben an sie gelten als widerrufen. Was belegt, woher ein Inhalt kam, bleibt.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { SessionRequest } from '../../ports/work-context-sessions'
import { transaction } from './work-context-schema'
import { nextGeneration } from './work-context-rows'
import { dropDerivationIfUnused } from './work-context-continuations'

const GONE = [
  'DELETE FROM session_links WHERE session=?',
  'DELETE FROM session_sources WHERE session=?',
  "DELETE FROM suggestions WHERE session=? AND state='open'",
  'DELETE FROM continuations WHERE session=?'
]

export function forgetSessions(
  db: DatabaseSync,
  { sessions, at }: Extract<SessionRequest, { op: 'forget-sessions' }>
): true {
  return transaction(db, () => {
    let changes = 0
    for (const session of sessions) {
      const bound = db.prepare('SELECT derivationId FROM continuations WHERE session=?').get(session)
      for (const sql of GONE) changes += Number(db.prepare(sql).run(session).changes)
      if (bound) dropDerivationIfUnused(db, String(bound['derivationId']))
      const revoked = db.prepare('UPDATE grants SET revoked=? WHERE session=? AND revoked IS NULL').run(at, session)
      changes += Number(revoked.changes)
    }
    // Beim zweiten Mal steht nichts mehr da; dann bleibt auch die Generation.
    if (changes) nextGeneration(db)
    return true as const
  })
}
