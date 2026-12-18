/**
 * Sessions und Verwendungen im Bestand der Arbeitsstände (Ticket 58). Je Session höchstens ein
 * Schreibziel (D12); eine Beziehung bleibt nach Entfernen des Anhangs als Startort oder früherer
 * Bezug stehen. Die Prüfung vor dem Versand ist eine Transaktion: Zustand, Fassung, Prüfsumme,
 * Identität, Freigabe, Lesen als Agent und Vormerken der Verwendung. Ein Widerruf oder eine andere
 * Identität wird nie durch eine neue Freigabe überdeckt (D54, ADR 0029).
 */
import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import * as v from 'valibot'
import type { SessionRequest } from '../../ports/work-context-sessions'
import { allowed, checkAccess } from '../../../shared/work-contexts/access'
import { baseContext, baseDigest } from '../../../shared/work-contexts/base-context'
import { lifecycleBlocks } from '../../../shared/work-contexts/lifecycle'
import { contextUseSchema, sessionLinkSchema } from '../../../shared/work-contexts/session-links'
import { transaction } from './work-context-schema'
import { nextGeneration, present, read, refuse, rowOf } from './work-context-rows'
import { accessOf, exists, visibleContent } from './work-context-access'
import { stateOf as lifecycleState } from './work-context-lifecycle'
import { structureOf } from './work-context-structure'

type Op<K> = Extract<SessionRequest, { op: K }>

const flags = v.object({ origin: v.number() })
const linkColumns =
  'SELECT l.session,l.contextId,l.origin,l.role,l.attachedRevision,l.attachedDigest,l.instance,l.account,l.created,l.updated ' +
  'FROM session_links l JOIN contexts c ON c.contextId=l.contextId WHERE c.projectId=?'

/** Eine Zeile als Beziehung; der Anhang besteht nur mit Fassung und Prüfsumme. */
function linkOf(row: Record<string, unknown>) {
  const { attachedRevision, attachedDigest, ...rest } = row
  const attached =
    attachedRevision === null || attachedRevision === undefined
      ? {}
      : { attached: { revision: attachedRevision, digest: attachedDigest } }
  return rowOf(sessionLinkSchema, { ...rest, origin: rowOf(flags, row)?.origin === 1, ...attached })
}

export function sessionLinks(db: DatabaseSync, { projectId }: Op<'session-links'>) {
  const links = db
    .prepare(linkColumns + ' ORDER BY l.created,l.rowid')
    .all(projectId)
    .map((row) => linkOf(row))
  const uses = db
    .prepare(
      'SELECT u.session,u.contextId,u.revision,u.commandId,u.outcome,u.at FROM context_uses u ' +
        'JOIN contexts c ON c.contextId=u.contextId WHERE c.projectId=? ORDER BY u.at,u.rowid'
    )
    .all(projectId)
    .map((row) => rowOf(contextUseSchema, row))
  return { links, uses }
}

export function attachSession(db: DatabaseSync, { projectId, id, link, at }: Op<'attach-session'>) {
  return transaction(db, () => {
    if (!exists(db, projectId, id)) return refuse('not-found')
    nextGeneration(db)
    // Höchstens ein Schreibziel je Session: Alle anderen Beziehungen werden früher zugeordnet.
    db.prepare(
      "UPDATE session_links SET role='none',attachedRevision=NULL,attachedDigest=NULL,updated=? WHERE session=? AND contextId<>?"
    ).run(at, link.session, id)
    const known = db.prepare('SELECT origin FROM session_links WHERE session=? AND contextId=?').get(link.session, id)
    const attached = link.attached ? [link.attached.revision, link.attached.digest] : [null, null]
    if (known)
      db.prepare(
        "UPDATE session_links SET role='target',attachedRevision=?,attachedDigest=?,instance=?,account=?,updated=? WHERE session=? AND contextId=?"
      ).run(...attached, link.instance, link.account, at, link.session, id)
    else
      db.prepare("INSERT INTO session_links VALUES(?,?,?,'target',?,?,?,?,?,?)").run(
        link.session,
        id,
        link.origin ? 1 : 0,
        ...attached,
        link.instance,
        link.account,
        at,
        at
      )
    return true
  })
}

export function detachSession(db: DatabaseSync, { projectId, session, at }: Op<'detach-session'>) {
  return transaction(db, () => {
    nextGeneration(db)
    db.prepare(
      "UPDATE session_links SET role='none',attachedRevision=NULL,attachedDigest=NULL,updated=? " +
        'WHERE session=? AND contextId IN (SELECT contextId FROM contexts WHERE projectId=?)'
    ).run(at, session, projectId)
    return true
  })
}

const deny = (cause: 'paused' | 'closed' | 'identity-changed' | 'revoked') => ({ reason: 'denied' as const, cause })

/** Die Prüfung vor dem Versand; liefert den Grundkontext, wie dieser Agent ihn heute lesen darf. */
export function reserveContext(db: DatabaseSync, { projectId, id, reservation, at }: Op<'reserve-context'>) {
  return transaction(db, () => {
    if (!exists(db, projectId, id)) return refuse('not-found')
    const { session, recipient, revision, digest, commandId } = reservation
    if (db.prepare('SELECT 1 FROM context_uses WHERE session=? AND commandId=?').get(session, commandId))
      return { kind: 'repeat' }
    const blocked = lifecycleBlocks(lifecycleState(db, id), 'other')
    if (blocked) return deny(blocked)
    const row = db.prepare('SELECT * FROM session_links WHERE session=? AND contextId=?').get(session, id)
    const link = row && linkOf(row)
    if (!link || link.role !== 'target' || link.attached?.revision !== revision || link.attached.digest !== digest)
      return refuse('stale')
    if (link.instance !== recipient.instance || link.account !== recipient.account) return deny('identity-changed')
    const content = read(db, projectId, id)
    if ('reason' in content) return content
    if (content.revision !== revision) return refuse('stale')
    let grantId: string | null = null
    const state = accessOf(db, { op: 'access', projectId, id })
    if ('reason' in state) return state
    const decision = checkAccess({ recipient, purpose: 'read', at, state })
    if (!allowed(decision)) {
      // Nur ohne jede Freigabe bestätigt „Mit Kontext senden“ eine neue; Widerruf und Wechsel bleiben.
      if (decision.cause !== 'no-grant') return decision
      grantId = randomUUID()
      db.prepare("INSERT INTO grants VALUES(?,?,'session','target',?,?,?,?,?,NULL)").run(
        grantId,
        id,
        recipient.session,
        recipient.instance,
        recipient.agent,
        recipient.account,
        at
      )
    }
    const as = { recipient, at }
    const visible = visibleContent(db, id, as, content)
    const rights = accessOf(db, { op: 'access', projectId, id })
    if ('reason' in rights) return rights
    const base = baseContext(visible.entries, structureOf(db, id), rights.sections)
    if (baseDigest(base) !== digest) return refuse('stale')
    nextGeneration(db)
    db.prepare("INSERT INTO context_uses VALUES(?,?,?,?,'pending',?,?)").run(
      session,
      commandId,
      id,
      revision,
      grantId,
      at
    )
    return { kind: 'ready', title: content.title, revision, base }
  })
}

const useRow = v.object({ grantId: v.optional(v.string()) })
export function settleContext(
  db: DatabaseSync,
  { projectId, id, session, commandId, outcome, at }: Op<'settle-context'>
) {
  return transaction(db, () => {
    if (!exists(db, projectId, id)) return refuse('not-found')
    const row = db
      .prepare("SELECT grantId FROM context_uses WHERE session=? AND commandId=? AND contextId=? AND outcome='pending'")
      .get(session, commandId, id)
    if (!row) return refuse('not-found')
    nextGeneration(db)
    if (outcome === 'refused') {
      // Nichts ging hinaus: Vormerkung und die eben erteilte Freigabe entfallen, der Anhang bleibt.
      const grantId = rowOf(useRow, present(row))?.grantId
      db.prepare('DELETE FROM context_uses WHERE session=? AND commandId=?').run(session, commandId)
      if (grantId) db.prepare('DELETE FROM grants WHERE grantId=?').run(grantId)
      return true
    }
    db.prepare('UPDATE context_uses SET outcome=?,at=? WHERE session=? AND commandId=?').run(
      outcome,
      at,
      session,
      commandId
    )
    // Einmalig: Nach Versand oder ungewissem Ausgang ist der Anhang verbraucht, nichts wird wiederholt.
    db.prepare(
      'UPDATE session_links SET attachedRevision=NULL,attachedDigest=NULL,updated=? WHERE session=? AND contextId=?'
    ).run(at, session, id)
    return true
  })
}
