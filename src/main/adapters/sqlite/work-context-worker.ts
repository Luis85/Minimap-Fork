/**
 * Der Bestand der Arbeitsstände in seinem Arbeits-Thread (Ticket 49). Jede schreibende
 * Anfrage ist eine Transaktion `BEGIN IMMEDIATE`: Zuordnung, Anlage und Änderung samt
 * Revision und Bestandsgeneration werden zusammen dauerhaft oder gar nicht. Lesen steht in
 * `work-context-rows.ts`, Änderungen und Entwürfe (Ticket 50) in `work-context-writes.ts`.
 */
import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { parentPort, workerData } from 'node:worker_threads'
import * as v from 'valibot'
import type { WorkContextRequest } from '../../ports/work-context-store'
import { decideBinding, type CheckoutFacts } from '../../../shared/work-contexts/binding'
import { failureOf, openStore, SCHEMA_STEPS, transaction, type SchemaSteps } from './work-context-schema'
import {
  CorruptRow,
  current,
  draftsOf,
  historyOf,
  nextGeneration,
  read,
  refuse,
  revisionOf,
  rowOf
} from './work-context-rows'
import { create, discardDraft, saveDraft, update } from './work-context-writes'
import {
  accessOf,
  check,
  exists,
  grant,
  guardContext,
  revoke,
  setSectionRight,
  visibleContent
} from './work-context-access'
import { addSection, moveSection, setSection, structure } from './work-context-structure'
import { compare, mark, milestones, restore } from './work-context-history'

const text = v.string()
const projectRow = v.object({ projectId: text, anchor: text, anchorPath: text })
const checkoutRow = v.object({ ...projectRow.entries, checkoutId: text, path: text, folder: text })

const knownCheckout =
  'SELECT c.checkoutId,c.projectId,c.path,c.folder,p.anchor,p.anchorPath FROM checkouts c JOIN projects p USING(projectId) WHERE '
function bind(db: DatabaseSync, facts: CheckoutFacts, at: number) {
  if (facts.kind === 'unreadable') return decideBinding(facts, {})
  return transaction(db, () => {
    const lookup = (where: string, value: string) => rowOf(checkoutRow, db.prepare(knownCheckout + where).get(value))
    const byAnchor = db.prepare('SELECT projectId,anchor,anchorPath FROM projects WHERE anchor=?').get(facts.anchor)
    const decision = decideBinding(facts, {
      byPath: lookup('c.path=?', facts.path),
      byFolder: lookup('c.folder=?', facts.folder),
      byAnchor: rowOf(projectRow, byAnchor)
    })
    if (decision.kind === 'unclear') return decision
    if (decision.kind === 'known')
      return { kind: 'bound', projectId: decision.projectId, checkoutId: decision.checkoutId }
    nextGeneration(db)
    const projectId = decision.kind === 'join' ? decision.projectId : randomUUID()
    if (decision.kind === 'new')
      db.prepare('INSERT INTO projects VALUES(?,?,?,?,?)').run(
        projectId,
        facts.kind,
        facts.anchor,
        facts.anchorPath,
        at
      )
    const checkoutId = randomUUID()
    db.prepare('INSERT INTO checkouts VALUES(?,?,?,?,?)').run(checkoutId, projectId, facts.path, facts.folder, at)
    return { kind: 'bound', projectId, checkoutId }
  })
}

const idRow = v.object({ id: text })
/** Mit `as` nur Stände, die der Empfänger heute auflisten darf. */
function list(db: DatabaseSync, { projectId, as }: Extract<WorkContextRequest, { op: 'list' }>) {
  const rows = db.prepare(current + ' ORDER BY c.created,c.rowid').all(projectId)
  return rows.filter((row) => !guardContext(db, rowOf(idRow, row)?.id ?? '', as, 'list'))
}

const withEntries = v.object({ entries: v.array(v.unknown()) })
type Read = Extract<WorkContextRequest, { op: 'read' | 'revision' | 'history' }>
/** Erst die Prüfung des Stands, dann der Inhalt, gefiltert nach den heutigen Abschnittsrechten. */
function guarded(db: DatabaseSync, request: Read, purpose: 'read' | 'history', work: () => unknown) {
  if (!exists(db, request.projectId, request.id)) return refuse('not-found')
  const denied = guardContext(db, request.id, request.as, purpose)
  if (denied) return denied
  const result = work()
  return v.is(withEntries, result) ? visibleContent(db, request.id, request.as, result) : result
}

type Ops = Exclude<WorkContextRequest, { op: 'close' }>
type Handlers = { [K in Ops['op']]: (db: DatabaseSync, request: Extract<Ops, { op: K }>) => unknown }
const handlers: Handlers = {
  bind: (db, request) => bind(db, request.facts, request.at),
  list,
  create,
  read: (db, request) => guarded(db, request, 'read', () => read(db, request.projectId, request.id)),
  revision: (db, request) =>
    guarded(db, request, 'read', () => revisionOf(db, request.projectId, request.id, request.revision)),
  history: (db, request) => guarded(db, request, 'history', () => historyOf(db, request.projectId, request.id)),
  update,
  drafts: (db, request) =>
    'reason' in read(db, request.projectId, request.id) ? refuse('not-found') : draftsOf(db, request.id),
  'save-draft': saveDraft,
  'discard-draft': discardDraft,
  access: accessOf,
  'set-section-right': setSectionRight,
  grant,
  revoke,
  check,
  structure,
  'set-section': setSection,
  'move-section': moveSection,
  'add-section': addSection,
  milestones,
  mark,
  compare,
  restore
}
function execute(db: DatabaseSync, request: Ops) {
  return (handlers[request.op] as (db: DatabaseSync, request: Ops) => unknown)(db, request)
}

/** Eine Verbindung je Arbeits-Thread; nach gescheitertem Öffnen versucht die nächste Anfrage es erneut. */
export function workContextDatabase(path: string, steps: SchemaSteps = SCHEMA_STEPS) {
  let connection: DatabaseSync | undefined
  return (request: WorkContextRequest): unknown => {
    if (request.op === 'close') {
      connection?.close()
      connection = undefined
      return true
    }
    try {
      if (!connection) {
        const opened = openStore(path, steps)
        if ('reason' in opened) return opened
        connection = opened.db
      }
      return execute(connection, request)
    } catch (error) {
      return refuse(error instanceof CorruptRow ? 'corrupt' : failureOf(error))
    }
  }
}

const start = v.safeParse(v.object({ workContextDatabase: v.string() }), workerData)
if (parentPort && start.success) {
  const port = parentPort
  const handle = workContextDatabase(start.output.workContextDatabase)
  port.on('message', (request: WorkContextRequest) => {
    port.postMessage(handle(request))
    if (request.op === 'close') port.close()
  })
}
