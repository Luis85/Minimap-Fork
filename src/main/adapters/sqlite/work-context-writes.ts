/**
 * Schreiben in den Bestand der Arbeitsstände (Ticket 50). Jede Anfrage ist eine Transaktion:
 * Vorgang, Einträge, Revision mit Herkunft, Konflikte und das Ende des bestätigten Entwurfs werden
 * zusammen dauerhaft oder gar nicht. Der Vorgang wird vor der Ausgangsrevision geprüft: Eine
 * Wiederholung nach verlorener Antwort liefert den aktuellen Stand und beim Ändern die damalige Revision.
 */
import { createHash, randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import * as v from 'valibot'
import type { WorkContextRequest } from '../../ports/work-context-store'
import {
  changeBase,
  highestBase,
  type EntryChange,
  type Provenance,
  type WorkContextDraftState
} from '../../../shared/work-contexts/entries'
import { idSchema, revisionSchema } from '../../../shared/work-contexts/model'
import { mergeChanges, type EntryState, type EntryWrite } from '../../../shared/work-contexts/merge'
import { transaction } from './work-context-schema'
import { current, entryAt, nextGeneration, read, refuse, rowOf, titleSince } from './work-context-rows'
import { decisionsOf, markDecisions } from './work-context-resolve'
import { guardWrite, visibleContent } from './work-context-access'
import { applyTemplate } from './work-context-structure'
import { guardLifecycle } from './work-context-lifecycle'
import { firstDraftReceipt, forgetDraftReceipt, matchesFirstDraft } from './work-context-draft-receipts'

type Op<K> = Extract<WorkContextRequest, { op: K }>

/** Der Inhalt eines Vorgangs ohne Zeitpunkt: Gleicher Inhalt ergibt dieselbe Prüfsumme. */
function digestOf(request: Op<'create'> | Op<'update'>) {
  // Die Prüfung des Empfängers gehört nicht zum Inhalt: Eine Wiederholung trägt einen neuen Zeitpunkt.
  const { at: _at, operationId: _id, ...content } = request
  if ('as' in content) delete content.as
  // Auch der Sicherungsstand nicht: Zwischen Vorgang und Wiederholung sicherte das Fenster vielleicht noch einmal.
  if ('draftSaved' in content) delete content.draftSaved
  return createHash('sha256').update(JSON.stringify(content)).digest('hex')
}

const operationRow = v.object({ digest: v.string(), contextId: v.string(), revision: revisionSchema })
/** Schon bekannt: der gespeicherte Vorgang oder `operation-reused`; sonst `undefined`. */
function known(db: DatabaseSync, request: Op<'create'> | Op<'update'>) {
  const found = rowOf(
    operationRow,
    db.prepare('SELECT digest,contextId,revision FROM operations WHERE operationId=?').get(request.operationId)
  )
  if (!found) return undefined
  const same = found.digest === digestOf(request) && (request.op === 'create' || found.contextId === request.id)
  return same ? found : refuse('operation-reused')
}

/** Beendet den bestätigten Entwurf, aber nur in der bestätigten Fassung: Eine neuere aus einem zweiten Fenster bleibt. */
function dropConfirmed(db: DatabaseSync, { id, draftId, draftSaved }: Op<'update'>) {
  if (draftId === undefined || draftSaved === undefined) return
  const removed = db
    .prepare('DELETE FROM drafts WHERE draftId=? AND contextId=? AND saved=?')
    .run(draftId, id, draftSaved)
  if (removed.changes > 0) forgetDraftReceipt(db, draftId)
}

interface Revision {
  id: string
  revision: number
  title: string
  provenance: Provenance
  operationId: string
  at: number
}
function addRevision(db: DatabaseSync, { id, revision, title, provenance, operationId, at }: Revision) {
  const generation = nextGeneration(db)
  db.prepare(
    'INSERT INTO revisions(contextId,revision,generation,origin,title,created,author,sourceSession,operationId) ' +
      'VALUES(?,?,?,?,?,?,?,?,?)'
  ).run(
    id,
    revision,
    generation,
    provenance.origin,
    title,
    at,
    provenance.author ?? null,
    provenance.sourceSession ?? null,
    operationId
  )
}

function writeEntry(db: DatabaseSync, id: string, revision: number, write: EntryWrite) {
  if (write.kind === 'add') db.prepare('INSERT INTO entries VALUES(?,?,?,?)').run(id, write.id, write.section, revision)
  db.prepare('INSERT INTO entry_versions VALUES(?,?,?,?)').run(id, write.id, revision, write.text)
}

function record(db: DatabaseSync, request: Op<'create'> | Op<'update'>, id: string, revision: number) {
  db.prepare('INSERT INTO operations VALUES(?,?,?,?)').run(request.operationId, digestOf(request), id, revision)
}

export function create(db: DatabaseSync, request: Op<'create'>) {
  return transaction(db, () => {
    const replay = known(db, request)
    if (replay) return 'reason' in replay ? replay : read(db, request.projectId, replay.contextId)
    // Der Vorgang legte einen inzwischen endgültig gelöschten Stand an: keine Wiederanlage (72).
    if (db.prepare('SELECT 1 FROM deleted_operations WHERE operationId=?').get(request.operationId))
      return refuse('not-found')
    const { projectId, title, entries, at } = request
    if (!db.prepare('SELECT 1 FROM projects WHERE projectId=?').get(projectId)) return refuse('not-found')
    if (new Set(entries.map((entry) => entry.id)).size !== entries.length) return refuse('invalid')
    const id = randomUUID()
    db.prepare('INSERT INTO contexts(contextId,projectId,revision,created,purpose) VALUES(?,?,1,?,?)').run(
      id,
      projectId,
      at,
      request.purpose ?? null
    )
    addRevision(db, { id, revision: 1, title, provenance: request.provenance, operationId: request.operationId, at })
    for (const entry of entries) writeEntry(db, id, 1, { kind: 'add', ...entry })
    if (request.template) applyTemplate(db, id, request.template, at)
    record(db, request, id, 1)
    return read(db, projectId, id)
  })
}

const currentRow = v.object({ revision: v.number(), title: v.string() })
const conflictField = v.object({ entryId: v.nullable(idSchema) })

/** Je betroffenem Eintrag der Stand zu `revision`, ohne sie zur eigenen Basis der Änderung. */
function statesOf(db: DatabaseSync, request: Op<'update'>, revision?: number) {
  const states = new Map<string, EntryState>()
  for (const change of request.changes) {
    const entryId = change.kind === 'add' ? change.entry.id : change.id
    const state = entryAt(db, request.id, entryId, revision ?? changeBase(change) ?? request.base)
    if (state) states.set(entryId, state)
  }
  return states
}

type Merged = Exclude<ReturnType<typeof mergeChanges>, { reason: string }>

/** Schreibt die neue Revision mit Einträgen und Konflikten; die Revision des Vorgangs. */
function commitMerge(db: DatabaseSync, request: Op<'update'>, current: number, merged: Merged) {
  const { id, base, provenance, operationId, at } = request
  if (!merged.changed) {
    nextGeneration(db)
    return current
  }
  const revision = current + 1
  addRevision(db, { id, revision, title: merged.title, provenance, operationId, at })
  for (const write of merged.writes) writeEntry(db, id, revision, write)
  const conflict = db.prepare('INSERT INTO conflicts VALUES(?,?,?,?,?,?,?,NULL)')
  for (const { entryId, kept, proposal } of merged.conflicts)
    conflict.run(randomUUID(), id, entryId, base, revision, kept, JSON.stringify(proposal))
  db.prepare('UPDATE contexts SET revision=? WHERE contextId=?').run(revision, id)
  return revision
}

const titleRow = v.object({ title: v.string() })
function merge(
  db: DatabaseSync,
  request: Op<'update'>,
  now: { revision: number; title: string },
  resolving: ReadonlySet<string>
) {
  const { id } = request
  const atBase = rowOf(
    titleRow,
    db
      .prepare('SELECT title FROM revisions WHERE contextId=? AND revision=?')
      .get(id, request.titleBase ?? request.base)
  )
  return mergeChanges({
    atBase: statesOf(db, request),
    now: statesOf(db, request, now.revision),
    title: {
      atBase: atBase?.title ?? now.title,
      now: now.title,
      next: request.title,
      keptSince: titleSince(db, id, now.title)
    },
    changes: request.changes,
    resolving
  })
}

/**
 * Auch bei Wiederholung endet nur der bestätigte Entwurf. Die nächste Eingabe des Nutzers
 * baut auf dem bestätigten Vorgang auf, auch wenn andere inzwischen weitergeschrieben haben.
 */
function confirmed(db: DatabaseSync, request: Op<'update'>, revision: number, operationRevision = revision) {
  if (operationRevision > revision) return refuse('corrupt')
  const { projectId, id, as } = request
  dropConfirmed(db, request)
  const result = read(db, projectId, id)
  if ('reason' in result) return result
  const content = visibleContent(db, id, as, result)
  if (operationRevision === revision || (as && as.recipient.kind !== 'user')) return content
  // Ein inzwischen entschiedener Konflikt fehlt in der heutigen Ansicht. Auch damals wurde dieses
  // Feld nicht geschrieben. Ein Vorgang ohne neue Fassung erbt keine Konflikte eines anderen Vorgangs.
  const operationConflicts = db
    .prepare(
      'SELECT k.entryId FROM conflicts k JOIN revisions r ON r.contextId=k.contextId AND r.revision=k.revision ' +
        'WHERE k.contextId=? AND k.revision=? AND r.operationId=? ORDER BY k.rowid'
    )
    .all(id, operationRevision, request.operationId)
    .map((row) => rowOf(conflictField, row)?.entryId ?? null)
  return { ...content, operationRevision, ...(operationConflicts.length && { operationConflicts }) }
}

/** `revive` (Ticket 56): Einträge, die eine Wiederherstellung aus gelöschtem Zustand zurückholt. */
export function update(db: DatabaseSync, request: Op<'update'>, revive: readonly string[] = []) {
  return transaction(db, () => updateWithin(db, request, revive))
}

/**
 * Die Änderung innerhalb einer schon offenen Transaktion (Ticket 61: Beiträge und Annahmen der Agenten
 * gehen mit ihren Vorschlägen in dieselbe). Jede Ablehnung kommt vor dem ersten Schreiben.
 */
export function updateWithin(db: DatabaseSync, request: Op<'update'>, revive: readonly string[] = []) {
  const { projectId, id } = request
  const now = rowOf(currentRow, db.prepare(current + ' AND c.contextId=?').get(projectId, id))
  if (!now) return refuse('not-found')
  // Zuerst die Rechte, auch vor einer Wiederholung: Nach einem Widerruf liefert sie nichts mehr.
  const denied = guardWrite(db, request) ?? guardLifecycle(db, request)
  if (denied) return denied
  const replay = known(db, request)
  if (replay) return 'reason' in replay ? replay : confirmed(db, request, now.revision, replay.revision)
  if (highestBase(request.base, request.titleBase, request.changes) > now.revision) return refuse('invalid')
  // Entscheidungen über Konflikte (55) vor dem Zusammenführen: Eine veraltete endet nie als neuer Konflikt.
  const decisions = decisionsOf(db, request, now)
  if ('reason' in decisions) return decisions
  const merged = merge(db, request, now, new Set([...decisions.resolving, ...revive]))
  if ('reason' in merged) return merged
  const decided = decisions.resolve.length + decisions.reopen.length > 0
  const revision = commitMerge(db, request, now.revision, { ...merged, changed: merged.changed || decided })
  markDecisions(db, revision, decisions)
  record(db, request, id, revision)
  return confirmed(db, request, revision)
}

const revisionRow = v.object({ revision: v.number() })
const ownerRow = v.object({ contextId: v.string(), saved: v.number() })

/** Wie die Bestätigung am Port, einschließlich der damaligen Zeile. Die Vorgangs-ID allein genügt
 * nicht: Ein anderes Fenster kann denselben Entwurf inzwischen verändert haben. */
function confirmedDraft(db: DatabaseSync, { projectId, id, draft, at }: Op<'save-draft'>) {
  const { operationId, base, title, titleBase, changes } = draft
  const previous = known(db, {
    op: 'update',
    projectId,
    id,
    at,
    operationId,
    base,
    title: title?.trim(),
    titleBase: title !== undefined && titleBase !== base ? titleBase : undefined,
    changes,
    provenance: { origin: 'user' },
    draftId: draft.id
  })
  return previous !== undefined && 'revision' in previous
}

function saveConfirmedDraft(
  db: DatabaseSync,
  id: string,
  stored: Unsaved,
  state: { at: number; known: number | undefined; retry: true | undefined; owner: ReturnType<typeof ownerOf> }
) {
  const { at, known, retry, owner } = state
  // Nach Verlust beider Antworten darf nur die nachweislich erste Sicherung ihren Stand liefern.
  // Auch eine jüngere Fassung kann wieder denselben Text und Vorgang tragen.
  if (retry && known === undefined && owner && matchesFirstDraft(db, id, stored, owner.saved))
    return { ...stored, saved: owner.saved }
  // Nach einem Neustart kennt das Fenster den offenen Ausgang nicht mehr. Die Bestätigung
  // selbst bleibt nachweisbar. Ein neuer Vorgang könnte jetzt eine fremde Änderung überschreiben.
  // Nur bei noch offenem Ausgang eine freie Zeile zum erneuten Abgleich anlegen (121).
  if (owner || !retry) return refuse('newer-draft')
  if (known === undefined || known === Number.MAX_SAFE_INTEGER) return refuse('invalid')
  return writeDraft(db, id, { ...stored, saved: Math.max(at, known + 1) })
}

export function saveDraft(db: DatabaseSync, request: Op<'save-draft'>) {
  const { projectId, id, draft, at } = request
  let remember: (() => void) | undefined
  const result = transaction(db, () => {
    const now = rowOf(
      revisionRow,
      db.prepare('SELECT revision FROM contexts WHERE projectId=? AND contextId=?').get(projectId, id)
    )
    if (!now) return refuse('not-found')
    if (highestBase(draft.base, draft.titleBase, draft.changes) > now.revision) return refuse('invalid')
    const { known, pending, fallbackId, retry, ...stored } = draft
    const owner = ownerOf(db, draft.id)
    if (owner && owner.contextId !== id) return refuse('invalid')
    // Zwei Fenster überschreiben nie gegenseitig ihren Entwurf (P1-7): nur über den zuletzt gekannten Stand.
    // Oder über sein eigenes voriges Sichern, dessen Antwort es noch nicht hat.
    const matches = owner?.saved === known
    const isOwn = matches || (pending !== undefined && isStored(db, draft.id, pending))
    // Beim Abgleich eines bestätigten Vorgangs genügt der Text aus pending allein nicht.
    const needsProof = retry ? !matches : !isOwn
    if (needsProof && !fallbackId && confirmedDraft(db, request))
      return saveConfirmedDraft(db, id, stored, { at, known, retry, owner })
    const row = { isOwn, saved: owner?.saved, at }
    if (fallbackId !== undefined) return saveLast(db, id, stored, { ...row, fallbackId })
    if (!isOwn) return refuse('stale')
    const written = writeRow(db, id, stored, row)
    if (!owner) remember = firstDraftReceipt(db, id, draft, written.saved)
    return written
  })
  remember?.()
  return result
}

/** `saved`: der Stand der Zeile dieses Entwurfs, falls es sie gibt; `isOwn`: Das Fenster darf sie schreiben. */
interface Row {
  isOwn: boolean
  saved: number | undefined
  at: number
}
const writeRow = (db: DatabaseSync, id: string, draft: Unsaved, { saved, at }: Row) =>
  writeDraft(db, id, { ...draft, saved: saved === undefined ? at : nextSaved(db, saved, draft, at) })

/** Das letzte Sichern einer Seite, die keine Antwort mehr hört: notfalls unter der Ersatz-ID, ohne schon Bestätigtes. */
function saveLast(db: DatabaseSync, id: string, draft: Unsaved, row: Row & { fallbackId: string }) {
  const isRow = row.isOwn && row.saved !== undefined
  if (!isRow && isStored(db, draft.id, draft)) return refuse('stale')
  // Was inzwischen bestätigt ist, auch ohne je gesichert zu sein, hebt danach niemand mehr heraus.
  const rest = unconfirmed(db, id, draft)
  if (rest.title === undefined && rest.changes.length === 0) {
    if (isRow) deleteDraft(db, draft.id)
    return refuse('stale')
  }
  if (row.isOwn) return writeRow(db, id, rest, row)
  if (ownerOf(db, row.fallbackId)) return refuse('stale')
  return writeDraft(db, id, { ...rest, id: row.fallbackId, saved: row.at })
}

const ownerOf = (db: DatabaseSync, draftId: string) =>
  rowOf(ownerRow, db.prepare('SELECT contextId,saved FROM drafts WHERE draftId=?').get(draftId))

type Texts = Pick<WorkContextDraftState, 'title' | 'changes'>
/** Steht in der Zeile genau dieser Text? */
const isStored = (db: DatabaseSync, draftId: string, { title, changes }: Texts) =>
  db
    .prepare('SELECT 1 FROM drafts WHERE draftId=? AND title IS ? AND changes=?')
    .get(draftId, title ?? null, JSON.stringify(changes)) !== undefined

/**
 * Derselbe Text behält seinen Stand: Sonst gälte er einem anderen Fenster, das ihn zeigt, als neuere Fassung (118).
 * Anderer Text steigt streng, auch in derselben Millisekunde; sonst glichen sich zwei Stände.
 */
const nextSaved = (db: DatabaseSync, saved: number, draft: Unsaved, at: number) =>
  isStored(db, draft.id, draft) ? saved : Math.max(at, saved + 1)

function writeDraft(db: DatabaseSync, id: string, draft: WorkContextDraftState) {
  forgetDraftReceipt(db, draft.id, draft)
  nextGeneration(db)
  db.prepare('INSERT OR REPLACE INTO drafts VALUES(?,?,?,?,?,?,?,?)').run(
    draft.id,
    id,
    draft.base,
    draft.operationId,
    draft.title ?? null,
    draft.titleBase ?? null,
    JSON.stringify(draft.changes),
    draft.saved
  )
  return draft
}

function deleteDraft(db: DatabaseSync, draftId: string) {
  nextGeneration(db)
  db.prepare('DELETE FROM drafts WHERE draftId=?').run(draftId)
  forgetDraftReceipt(db, draftId)
}

type Unsaved = Omit<WorkContextDraftState, 'saved'>
/**
 * Was aus dem Entwurf seit seiner Basis nicht genau so bestätigt ist. Ein neuer Eintrag, der schon bestätigt und danach weiter
 * geändert ist, wird eine Bearbeitung auf seiner ersten Fassung: Ein zweites Anlegen wiese jede Bestätigung ab.
 */
function unconfirmed(db: DatabaseSync, id: string, draft: Unsaved): Unsaved {
  const { title, titleBase, changes, ...rest } = draft
  const written = db.prepare(
    'SELECT 1 FROM entry_versions WHERE contextId=? AND entryId=? AND revision>? AND text IS ?'
  )
  const first = db.prepare('SELECT min(revision) AS revision FROM entry_versions WHERE contextId=? AND entryId=?')
  const named = db.prepare('SELECT 1 FROM revisions WHERE contextId=? AND revision>? AND title=?')
  const isNamed = title === undefined || named.get(id, titleBase ?? draft.base, title) !== undefined
  const open = changes.flatMap((change): EntryChange[] => {
    if (change.kind !== 'add') {
      const text = change.kind === 'edit' ? change.text : null
      return written.get(id, change.id, change.base ?? draft.base, text) ? [] : [change]
    }
    const { id: entryId, text } = change.entry
    if (written.get(id, entryId, 0, text)) return []
    const added = v.safeParse(revisionRow, first.get(id, entryId))
    return [added.success ? { kind: 'edit', id: entryId, text, base: added.output.revision } : change]
  })
  return { ...rest, ...(!isNamed && { title, ...(titleBase !== undefined && { titleBase }) }), changes: open }
}

/** Verwirft nur die Fassung, die der Rufer nennt (118): Sicherte ein anderes Fenster sie weiter, bleibt dessen Text. */
export function discardDraft(db: DatabaseSync, { projectId, id, draftId, draftSaved }: Op<'discard-draft'>) {
  return transaction(db, () => {
    if (!db.prepare('SELECT 1 FROM contexts WHERE projectId=? AND contextId=?').get(projectId, id))
      return refuse('not-found')
    const owner = ownerOf(db, draftId)
    if (owner?.contextId !== id) return true
    if (owner.saved !== draftSaved) return refuse('newer-draft')
    deleteDraft(db, draftId)
    return true
  })
}
