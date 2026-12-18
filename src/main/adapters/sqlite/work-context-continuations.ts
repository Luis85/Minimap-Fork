/**
 * Bestätigte Übergaben in einen neuen Chat im Bestand (Ticket 70). Eine Bindung nennt die Ableitung
 * des Nutzers (64), die Prüfsumme des bestätigten Texts und die Identität des neuen Chats. Vor dem
 * Versand prüft `reserveContinuation` wie `reserveContext` (58) in einer Transaktion: Lebenszyklus,
 * Identität, unveränderten Text, die Freigabe des Empfängers (ohne jede Freigabe bestätigt der
 * ausdrückliche Auftrag eine neue, Widerruf und Wechsel bleiben) und die Ableitung mit den heutigen
 * Rechten dieses Empfängers. Eine Ablehnung schreibt ihren Grund an die Bindung: Erst eine neue
 * Prüfung durch den Nutzer bindet wieder bereit.
 */
import type { DatabaseSync } from 'node:sqlite'
import * as v from 'valibot'
import type { ContinuationRequest } from '../../ports/work-context-continuations'
import {
  ACCESS_REASONS,
  allowed,
  checkAccess,
  type AccessState,
  type Denied,
  type Grant
} from '../../../shared/work-contexts/access'
import { textDigest } from '../../../shared/work-contexts/base-context'
import type { ContinuationBlock } from '../../../shared/work-contexts/continuations'
import { useDerivation, type DerivationFacts } from '../../../shared/work-contexts/derivations'
import { lifecycleBlocks } from '../../../shared/work-contexts/lifecycle'
import { transaction } from './work-context-schema'
import { nextGeneration, present, refuse, rowOf } from './work-context-rows'
import { accessOf, exists } from './work-context-access'
import { stateOf as lifecycleState } from './work-context-lifecycle'
import { oneOf } from './work-context-derivations'
import { factsOf } from './work-context-derivation-facts'
import { provisionalGrant } from './work-context-sessions'

type Op<K> = Extract<ContinuationRequest, { op: K }>

const text = v.string()
const row = v.object({
  session: text,
  owner: text,
  contextId: text,
  derivationId: text,
  digest: text,
  source: text,
  instance: text,
  account: text,
  created: v.number(),
  commandId: v.optional(text),
  grantId: v.optional(text),
  outcome: v.optional(v.picklist(['pending', 'sent', 'unclear'])),
  blocked: v.optional(text),
  text: v.optional(text)
})
type Row = v.InferOutput<typeof row>

const columns =
  'c.session,c.owner,c.contextId,c.derivationId,c.digest,c.source,c.instance,c.account,c.created,c.commandId,c.grantId,c.outcome,c.blocked,d.text'
const SELECT = `SELECT ${columns} FROM continuations c LEFT JOIN derivations d ON d.derivationId=c.derivationId`

function rowFrom(value: Record<string, unknown> | undefined): Row | undefined {
  return value ? rowOf(row, present(value as Parameters<typeof present>[0])) : undefined
}
const bindingOf = (db: DatabaseSync, session: string) => rowFrom(db.prepare(`${SELECT} WHERE c.session=?`).get(session))

/** Alle Bindungen des Projekts; eine verworfene Ableitung lässt den Text leer. */
export function continuations(db: DatabaseSync, { projectId }: Op<'continuations'>) {
  return db
    .prepare(`${SELECT} WHERE c.owner=? ORDER BY c.created,c.rowid`)
    .all(projectId)
    .flatMap((value) => rowFrom(value) ?? [])
    .map((item) => ({
      session: item.session,
      source: item.source,
      contextId: item.contextId,
      derivationId: item.derivationId,
      digest: item.digest,
      text: item.text ?? '',
      created: item.created,
      ...(item.outcome && { outcome: item.outcome }),
      ...(item.blocked && { blocked: item.blocked })
    }))
}

/**
 * Rechnet beim Öffnen des Bestands jede noch vorgemerkte Übergabe als ungewiss ab (wie 58): Ein
 * Versand aus einem früheren Lauf hat sein Ergebnis nicht mehr gemeldet. Einmal festgehalten,
 * nie wiederholt; danach entscheidet der Nutzer, ob er neu prüft oder entfernt.
 */
export function settleOrphanedContinuations(db: DatabaseSync) {
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='continuations'").get()) return
  db.prepare("UPDATE continuations SET outcome='unclear' WHERE outcome='pending'").run()
}

/** Entfernt eine Zusammenfassung, die nur diese Übergabe trug: keine andere Bindung, keine Fassung davon, nicht freigegeben. */
function dropDerivationIfUnused(db: DatabaseSync, derivationId: string) {
  db.prepare(
    `DELETE FROM derivations WHERE derivationId=? AND released IS NULL
       AND NOT EXISTS (SELECT 1 FROM continuations WHERE derivationId=?)
       AND NOT EXISTS (SELECT 1 FROM derivations WHERE parent=?)`
  ).run(derivationId, derivationId, derivationId)
}

/** Eine übermittelte Übergabe bleibt als Nachweis; eine ungewisse darf der Nutzer neu prüfen oder entfernen. */
const settledFor = (outcome: string | undefined) => outcome === 'pending' || outcome === 'sent'

/** Bindet neu: Eine bereite, gesperrte oder ungewisse Bindung desselben Chats wird ersetzt, eine übermittelte nie. */
export function bindContinuation(db: DatabaseSync, { projectId, id, binding, at }: Op<'bind-continuation'>) {
  return transaction(db, () => {
    if (!exists(db, projectId, id)) return refuse('not-found')
    const doc = oneOf(db, id, binding.derivationId)
    if (!doc) return refuse('not-found')
    const previous = bindingOf(db, binding.session)
    if (previous && (previous.owner !== projectId || settledFor(previous.outcome))) return refuse('invalid')
    nextGeneration(db)
    db.prepare('INSERT OR REPLACE INTO continuations VALUES(?,?,?,?,?,?,?,?,?,NULL,NULL,NULL,NULL,NULL)').run(
      binding.session,
      projectId,
      id,
      doc.id,
      textDigest(doc.text),
      binding.source,
      binding.instance,
      binding.account,
      at
    )
    if (previous && previous.derivationId !== doc.id) dropDerivationIfUnused(db, previous.derivationId)
    return true
  })
}

/** Entfernt eine nicht übermittelte Bindung samt ihrer sonst unbenutzten Zusammenfassung. */
export function dropContinuation(db: DatabaseSync, { projectId, session }: Op<'drop-continuation'>) {
  return transaction(db, () => {
    const found = bindingOf(db, session)
    if (!found || found.owner !== projectId) return true
    if (settledFor(found.outcome)) return refuse('invalid')
    nextGeneration(db)
    db.prepare('DELETE FROM continuations WHERE session=?').run(session)
    dropDerivationIfUnused(db, found.derivationId)
    return true
  })
}

/** Die Tatsachen mit der Sessionfreigabe, die der ausdrückliche Auftrag eben erteilen würde. */
function withGrant(facts: DerivationFacts, id: string, grant: Grant | undefined): DerivationFacts {
  if (!grant) return facts
  const add = (state: AccessState): AccessState => ({ ...state, grants: [...state.grants, grant] })
  return {
    at: facts.at,
    home: add(facts.home),
    source: (source) => {
      const today = facts.source(source)
      return today && source.contextId === id ? { ...today, access: add(today.access) } : today
    }
  }
}

const denied = (cause: Denied['cause']): Denied => ({ reason: 'denied', cause })
const accessCause = v.picklist(ACCESS_REASONS)
/** Die Ablehnung zu einer schon festgehaltenen Sperre, ohne sie neu zu schreiben. */
function stillBlocked(cause: string) {
  if (v.is(accessCause, cause)) return denied(cause)
  if (cause === 'changed') return refuse('stale')
  return refuse(cause === 'source-missing' ? 'not-found' : 'invalid')
}

/** Die Prüfung vor dem Versand; liefert den bestätigten Text, wie dieser Empfänger ihn heute bekommt. */
export function reserveContinuation(db: DatabaseSync, { projectId, reservation, at }: Op<'reserve-continuation'>) {
  return transaction(db, () => {
    const { session, recipient, commandId } = reservation
    const found = bindingOf(db, session)
    if (!found || found.owner !== projectId) return { kind: 'none' }
    if (found.commandId === commandId) return { kind: 'repeat' }
    // Ungewiss übermittelt: kein Auftrag geht still ohne Übergabe hinaus, bis der Nutzer neu prüft oder entfernt.
    if (found.outcome === 'unclear') return refuse('stale')
    if (found.outcome) return { kind: 'none' }
    /** Hält den Grund an der Bindung fest; die Ablehnung selbst geht unverändert zurück. */
    function block<T>(cause: ContinuationBlock, reply: T): T {
      nextGeneration(db)
      db.prepare('UPDATE continuations SET blocked=?,at=? WHERE session=?').run(cause, at, session)
      return reply
    }
    // Gesperrt bleibt gesperrt, bis der Nutzer neu prüft: Erst `bindContinuation` hebt die Sperre auf.
    if (found.blocked) return stillBlocked(found.blocked)
    const id = found.contextId
    if (!exists(db, projectId, id)) return block('source-missing', refuse('not-found'))
    const paused = lifecycleBlocks(lifecycleState(db, id), 'other')
    if (paused) return block(paused, denied(paused))
    if (found.instance !== recipient.instance || found.account !== recipient.account)
      return block('identity-changed', denied('identity-changed'))
    const doc = oneOf(db, id, found.derivationId)
    if (!doc) return block('source-missing', refuse('not-found'))
    if (textDigest(doc.text) !== found.digest) return block('changed', refuse('stale'))
    const state = accessOf(db, { op: 'access', projectId, id })
    if ('reason' in state) return state
    const decision = checkAccess({ recipient, purpose: 'read', at, state })
    if (!allowed(decision) && decision.cause !== 'no-grant') return block(decision.cause, decision)
    const grant = allowed(decision) ? undefined : provisionalGrant(recipient, at)
    const use = useDerivation(doc, withGrant(factsOf(db, projectId, id, at), id, grant), {
      recipient,
      purpose: 'read'
    })
    if (use.kind === 'unclear') return block('unclear-origin', refuse('invalid'))
    if (use.kind === 'locked')
      return block(use.cause, use.cause === 'source-missing' ? refuse('not-found') : denied(use.cause))
    // Seit der Bestätigung geänderter Inhalt der Quelle: erst neu prüfen, wie beim Grundkontext.
    if (use.stale) return block('changed', refuse('stale'))
    nextGeneration(db)
    if (grant)
      db.prepare("INSERT INTO grants VALUES(?,?,'session','target',?,?,?,?,?,NULL)").run(
        grant.id,
        id,
        recipient.session,
        recipient.instance,
        recipient.agent,
        recipient.account,
        at
      )
    db.prepare(
      "UPDATE continuations SET commandId=?,grantId=?,outcome='pending',blocked=NULL,at=? WHERE session=?"
    ).run(commandId, grant?.id ?? null, at, session)
    return { kind: 'ready', text: use.text, contextId: id, derivationId: doc.id }
  })
}

/** Das Ergebnis des Anbieters; `refused` gibt Vormerkung und eben erteilte Freigabe frei. */
export function settleContinuation(
  db: DatabaseSync,
  { projectId, session, commandId, outcome, at }: Op<'settle-continuation'>
) {
  return transaction(db, () => {
    const found = bindingOf(db, session)
    if (!found || found.owner !== projectId || found.commandId !== commandId || found.outcome !== 'pending')
      return refuse('not-found')
    nextGeneration(db)
    if (outcome === 'refused') {
      // Ein inzwischen erklärter Widerruf bleibt stehen: Er geht jeder späteren Bestätigung vor (D54).
      if (found.grantId) db.prepare('DELETE FROM grants WHERE grantId=? AND revoked IS NULL').run(found.grantId)
      db.prepare('UPDATE continuations SET commandId=NULL,grantId=NULL,outcome=NULL,at=? WHERE session=?').run(
        at,
        session
      )
      return true
    }
    // Einmalig: Nach Versand oder ungewissem Ausgang ist die Übergabe verbraucht.
    db.prepare('UPDATE continuations SET outcome=?,at=? WHERE session=?').run(outcome, at, session)
    return true
  })
}
