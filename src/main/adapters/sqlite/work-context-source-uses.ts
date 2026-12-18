/**
 * Verwendungen von Wissensquellen (Ticket 63; D22, D54). Beim Versand prüft eine Transaktion jede
 * bestätigte Auswahl der Session neu: Freigabe, Identität, heutige Rechte und Prüfsumme. Erst dann
 * merkt sie die Fassung für genau diesen Auftrag vor; die Antwort des Anbieters macht daraus eine
 * Verwendung, eine ungewisse oder, bei klarer Ablehnung, wieder eine bestätigte Auswahl. Was die
 * Prüfung nicht besteht, verfällt: Alter Inhalt bleibt nach einem Widerruf gesperrt.
 */
import type { DatabaseSync } from 'node:sqlite'
import * as v from 'valibot'
import type { ReservedSource, SourceRequest } from '../../ports/work-context-sources'
import { allowed, checkAccess, type Denied } from '../../../shared/work-contexts/access'
import { preparedSchema, selected, sourceDigest, type Prepared } from '../../../shared/work-contexts/sources'
import { transaction } from './work-context-schema'
import { nextGeneration, rowOf } from './work-context-rows'
import { accessOf } from './work-context-access'
import { contextOf, preparedOf, projectPath, sectionsAt } from './work-context-sources'

type Op<K> = Extract<SourceRequest, { op: K }>

const text = v.string()
const pendingRow = v.object({ contextId: text, prepared: text })

type Checked = { item: ReservedSource; prepared: Prepared } | Denied | typeof stale
const stale = { reason: 'stale' } as const

/** Eine bestätigte Auswahl, wie sie dieser Agent heute lesen darf; sonst warum nicht. */
function check(db: DatabaseSync, request: Op<'reserve-sources'>, contextId: string, prepared: Prepared): Checked {
  const context = contextOf(db, contextId)
  const rights = context && accessOf(db, { op: 'access', projectId: context.projectId, id: contextId })
  if (!context || !rights || 'reason' in rights) return stale
  const grant = rights.grants.find((item) => item.id === prepared.grant)
  if (!grant || grant.revoked !== undefined) return { reason: 'denied', cause: 'revoked' }
  const as = { recipient: request.recipient, at: request.at }
  const decision = checkAccess({ ...as, purpose: 'read', state: rights })
  if (!allowed(decision)) return decision
  const sections = sectionsAt(db, context.projectId, contextId, prepared.revision, as)
  const chosen = sections && selected(sections, prepared.sections)
  if (!chosen || sourceDigest(prepared.revision, chosen) !== prepared.digest) return stale
  const project = projectPath(db, context.projectId)
  const { projectId, title } = context
  return { item: { contextId, projectId, title, project, revision: prepared.revision, sections: chosen }, prepared }
}

/**
 * Alle bestätigten Auswahlen der Session für diesen Auftrag. Besteht eine die Prüfung nicht, geht
 * keine hinaus; die durchgefallene verfällt und der Grund kommt zurück. Derselbe Auftrag noch einmal
 * ergibt `repeat`: Nichts wird neu vorgemerkt.
 */
export function reserveSources(db: DatabaseSync, request: Op<'reserve-sources'>) {
  const { projectId, recipient, commandId, at } = request
  return transaction(db, () => {
    if (db.prepare('SELECT 1 FROM source_uses WHERE session=? AND commandId=?').get(recipient.session, commandId))
      return { kind: 'repeat' }
    const rows = db
      .prepare(
        'SELECT contextId,prepared FROM session_sources WHERE owner=? AND session=? AND prepared IS NOT NULL ORDER BY created,rowid'
      )
      .all(projectId, recipient.session)
      .flatMap((row) => rowOf(pendingRow, row) ?? [])
    if (!rows.length) return { kind: 'none' }
    nextGeneration(db)
    const checked = rows.map((row) => {
      const prepared = preparedOf(row.prepared)
      return { contextId: row.contextId, result: prepared ? check(db, request, row.contextId, prepared) : stale }
    })
    const failed = checked.filter(({ result }) => !('item' in result))
    const clear = db.prepare('UPDATE session_sources SET prepared=NULL,updated=? WHERE session=? AND contextId=?')
    if (failed.length) {
      for (const { contextId } of failed) clear.run(at, recipient.session, contextId)
      return failed[0]!.result
    }
    const insert = db.prepare("INSERT INTO source_uses VALUES(?,?,?,?,?,?,?,?,'pending',?)")
    const items = checked.flatMap(({ contextId, result }) => {
      if (!('item' in result)) return []
      const { prepared, item } = result
      insert.run(
        projectId,
        recipient.session,
        commandId,
        contextId,
        prepared.revision,
        JSON.stringify(prepared.sections),
        prepared.digest,
        prepared.grant,
        at
      )
      clear.run(at, recipient.session, contextId)
      return [item]
    })
    return { kind: 'reserved', items }
  })
}

/** Gespeichertes JSON; was keins ist, ergibt nichts und fällt an der Prüfung danach durch. */
function jsonOf(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const useRow = v.object({
  contextId: text,
  revision: v.number(),
  sections: text,
  digest: text,
  grantId: text
})

/**
 * Nach der Antwort des Anbieters. Angenommen oder ungewiss: Die Fassung gilt als verwendet bzw.
 * ungewiss, ohne Wiederholung. Klar abgelehnt: nie gesendet; die Auswahl ist wieder bestätigt, solange
 * Quelle und Freigabe bestehen und keine neue bestätigt wurde.
 */
export function settleSources(db: DatabaseSync, { projectId, session, commandId, outcome }: Op<'settle-sources'>) {
  return transaction(db, () => {
    const select =
      "SELECT contextId,revision,sections,digest,grantId FROM source_uses WHERE owner=? AND session=? AND commandId=? AND outcome='pending'"
    const rows = db
      .prepare(select)
      .all(projectId, session, commandId)
      .flatMap((row) => rowOf(useRow, row) ?? [])
    if (!rows.length) return true
    nextGeneration(db)
    if (outcome !== 'refused') {
      db.prepare(
        "UPDATE source_uses SET outcome=? WHERE owner=? AND session=? AND commandId=? AND outcome='pending'"
      ).run(outcome, projectId, session, commandId)
      return true
    }
    const restore = db.prepare(
      'UPDATE session_sources SET prepared=? WHERE owner=? AND session=? AND contextId=? AND prepared IS NULL ' +
        'AND EXISTS(SELECT 1 FROM grants g WHERE g.grantId=? AND g.revoked IS NULL)'
    )
    for (const row of rows) {
      // Was nicht zum Schema passt, kommt nicht zurück; die Auswahl gilt dann als nicht vorgemerkt.
      const { revision, digest, grantId: grant } = row
      const read = v.safeParse(preparedSchema, { revision, sections: jsonOf(row.sections), digest, grant })
      if (read.success) restore.run(JSON.stringify(read.output), projectId, session, row.contextId, row.grantId)
    }
    db.prepare("DELETE FROM source_uses WHERE owner=? AND session=? AND commandId=? AND outcome='pending'").run(
      projectId,
      session,
      commandId
    )
    return true
  })
}
