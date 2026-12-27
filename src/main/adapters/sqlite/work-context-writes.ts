/**
 * Schreiben in den Bestand der Arbeitsstände (Ticket 50). Jede Anfrage ist eine Transaktion:
 * Vorgang, Einträge, Revision mit Herkunft, Konflikte und das Ende des bestätigten Entwurfs werden
 * zusammen dauerhaft oder gar nicht. Der Vorgang wird vor der Ausgangsrevision geprüft: Eine
 * Wiederholung nach verlorener Antwort liefert das vorhandene Ergebnis ohne neue Revision.
 */
import { createHash, randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import * as v from 'valibot'
import type { WorkContextRequest } from '../../ports/work-context-store'
import {
  changeBase,
  highestBase,
  type Provenance,
  type WorkContextDraftState
} from '../../../shared/work-contexts/entries'
import { mergeChanges, type EntryState, type EntryWrite } from '../../../shared/work-contexts/merge'
import { transaction } from './work-context-schema'
import { current, entryAt, nextGeneration, read, refuse, rowOf, titleSince } from './work-context-rows'
import { decisionsOf, markDecisions } from './work-context-resolve'
import { guardWrite, visibleContent } from './work-context-access'
import { applyTemplate } from './work-context-structure'
import { guardLifecycle } from './work-context-lifecycle'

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

const operationRow = v.object({ digest: v.string(), contextId: v.string() })
/** Schon bekannt: das vorhandene Ergebnis oder `operation-reused`; sonst `undefined`. */
function known(db: DatabaseSync, request: Op<'create'> | Op<'update'>) {
  const found = rowOf(
    operationRow,
    db.prepare('SELECT digest,contextId FROM operations WHERE operationId=?').get(request.operationId)
  )
  if (!found) return undefined
  const same = found.digest === digestOf(request) && (request.op === 'create' || found.contextId === request.id)
  if (!same) return refuse('operation-reused')
  // Auch die Wiederholung beendet den bestätigten Entwurf, falls er inzwischen erneut gesichert wurde.
  if (request.op === 'update') dropConfirmed(db, request, found.contextId)
  return read(db, request.projectId, found.contextId)
}

/** Beendet den bestätigten Entwurf, aber nur in der bestätigten Fassung: Eine neuere aus einem zweiten Fenster bleibt. */
function dropConfirmed(db: DatabaseSync, { draftId, draftSaved }: Op<'update'>, id: string) {
  if (draftId === undefined || draftSaved === undefined) return
  db.prepare('DELETE FROM drafts WHERE draftId=? AND contextId=? AND saved=?').run(draftId, id, draftSaved)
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
    if (replay) return replay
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

/** Das Ergebnis, wie der Empfänger es sehen darf. */
function shown(db: DatabaseSync, request: Op<'update'>, result: ReturnType<typeof read>) {
  return 'reason' in result ? result : visibleContent(db, request.id, request.as, result)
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
  if (replay) return shown(db, request, replay)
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
  dropConfirmed(db, request, id)
  return shown(db, request, read(db, projectId, id))
}

const revisionRow = v.object({ revision: v.number() })
const ownerRow = v.object({ contextId: v.string(), saved: v.number() })
export function saveDraft(db: DatabaseSync, { projectId, id, draft, at }: Op<'save-draft'>) {
  return transaction(db, () => {
    const now = rowOf(
      revisionRow,
      db.prepare('SELECT revision FROM contexts WHERE projectId=? AND contextId=?').get(projectId, id)
    )
    if (!now) return refuse('not-found')
    if (highestBase(draft.base, draft.titleBase, draft.changes) > now.revision) return refuse('invalid')
    const { known: _known, pending, fallbackId, ...stored } = draft
    const owner = ownerOf(db, draft.id)
    if (owner && owner.contextId !== id) return refuse('invalid')
    // Zwei Fenster überschreiben nie gegenseitig ihren Entwurf (P1-7): nur über den zuletzt gekannten Stand.
    // Oder über sein eigenes voriges Sichern, dessen Antwort es noch nicht hat.
    const isOwn = owner?.saved === draft.known || (pending !== undefined && isStored(db, draft.id, pending))
    // Ohne Zeile kann der Entwurf schon bestätigt sein, auch einer, der nie gesichert war.
    if (fallbackId !== undefined && !(owner && isOwn) && isKept(db, id, stored)) return refuse('stale')
    if (isOwn) return writeDraft(db, id, { ...stored, saved: owner ? nextSaved(db, owner.saved, stored, at) : at })
    if (fallbackId === undefined || ownerOf(db, fallbackId)) return refuse('stale')
    return writeDraft(db, id, { ...stored, id: fallbackId, saved: at })
  })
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

type Unsaved = Omit<WorkContextDraftState, 'saved'>
/** Steht der Entwurf schon genau so in seiner Zeile, oder ist alles daraus seit seiner Basis bestätigt? */
function isKept(db: DatabaseSync, id: string, draft: Unsaved): boolean {
  const { title = null, changes } = draft
  if (isStored(db, draft.id, draft)) return true
  const written = db.prepare(
    'SELECT 1 FROM entry_versions WHERE contextId=? AND entryId=? AND revision>? AND text IS ?'
  )
  const named = db.prepare('SELECT 1 FROM revisions WHERE contextId=? AND revision>? AND title=?')
  return (
    (title === null || named.get(id, draft.titleBase ?? draft.base, title) !== undefined) &&
    changes.every((change) =>
      change.kind === 'add'
        ? written.get(id, change.entry.id, 0, change.entry.text)
        : written.get(id, change.id, change.base ?? draft.base, change.kind === 'edit' ? change.text : null)
    )
  )
}

/** Verwirft nur die Fassung, die der Rufer nennt (118): Sicherte ein anderes Fenster sie weiter, bleibt dessen Text. */
export function discardDraft(db: DatabaseSync, { projectId, id, draftId, draftSaved }: Op<'discard-draft'>) {
  return transaction(db, () => {
    if (!db.prepare('SELECT 1 FROM contexts WHERE projectId=? AND contextId=?').get(projectId, id))
      return refuse('not-found')
    const owner = ownerOf(db, draftId)
    if (owner?.contextId !== id) return true
    if (owner.saved !== draftSaved) return refuse('newer-draft')
    nextGeneration(db)
    db.prepare('DELETE FROM drafts WHERE draftId=?').run(draftId)
    return true
  })
}
