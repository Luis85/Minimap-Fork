/**
 * Der Bestand der Arbeitsstände in seinem Arbeits-Thread (Ticket 49). Jede schreibende
 * Anfrage ist eine Transaktion `BEGIN IMMEDIATE`: Zuordnung, Anlage und Änderung samt
 * Revision und Bestandsgeneration werden zusammen dauerhaft oder gar nicht.
 */
import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { parentPort, workerData } from 'node:worker_threads'
import * as v from 'valibot'
import type { WorkContextRequest } from '../../ports/work-context-store'
import { decideBinding, type CheckoutFacts } from '../../../shared/work-contexts/binding'
import type { WorkContextReason } from '../../../shared/work-contexts/model'
import { failureOf, openStore } from './work-context-schema'

type Op<K> = Extract<WorkContextRequest, { op: K }>
const refuse = (reason: WorkContextReason) => ({ reason })

/** Eine gespeicherte Zeile passt nicht zum Schema. */
class CorruptRow extends Error {}
const text = v.string()
const projectRow = v.object({ projectId: text, anchor: text, anchorPath: text })
const checkoutRow = v.object({ ...projectRow.entries, checkoutId: text, path: text, folder: text })
const currentRow = v.object({ revision: v.number(), title: text })
function rowOf<T>(schema: v.GenericSchema<unknown, T>, row: unknown): T | undefined {
  if (row === undefined) return undefined
  const read = v.safeParse(schema, row)
  if (!read.success) throw new CorruptRow()
  return read.output
}

function transaction<T>(db: DatabaseSync, work: () => T) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } finally {
    if (db.isTransaction) db.exec('ROLLBACK')
  }
}

/** Die nächste Bestandsgeneration; jede schreibende Transaktion nimmt genau eine. */
function nextGeneration(db: DatabaseSync) {
  const row = db.prepare('UPDATE store SET generation=generation+1 RETURNING generation').get()
  const generation = rowOf(v.object({ generation: v.number() }), row)?.generation
  if (generation === undefined) throw new CorruptRow()
  return generation
}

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

const current =
  'SELECT c.contextId AS id,c.projectId,r.title,c.revision,c.created,r.created AS updated,r.content ' +
  'FROM contexts c JOIN revisions r ON r.contextId=c.contextId AND r.revision=c.revision WHERE c.projectId=?'
function read(db: DatabaseSync, projectId: string, id: string) {
  return db.prepare(current + ' AND c.contextId=?').get(projectId, id) ?? refuse('not-found')
}

function list(db: DatabaseSync, projectId: string) {
  return db
    .prepare(current + ' ORDER BY c.created,c.rowid')
    .all(projectId)
    .map(({ content: _content, ...summary }) => summary)
}

function addRevision(db: DatabaseSync, id: string, revision: number, title: string, content: string, at: number) {
  const generation = nextGeneration(db)
  db.prepare('INSERT INTO revisions VALUES(?,?,?,?,?,?,?)').run(id, revision, generation, 'user', title, content, at)
}

function create(db: DatabaseSync, { projectId, title, content, at }: Op<'create'>) {
  return transaction(db, () => {
    if (!db.prepare('SELECT 1 FROM projects WHERE projectId=?').get(projectId)) return refuse('not-found')
    const id = randomUUID()
    db.prepare('INSERT INTO contexts VALUES(?,?,1,?)').run(id, projectId, at)
    addRevision(db, id, 1, title, content, at)
    return read(db, projectId, id)
  })
}

function update(db: DatabaseSync, { projectId, id, base, title, content, at }: Op<'update'>) {
  return transaction(db, () => {
    const now = rowOf(currentRow, db.prepare(current + ' AND c.contextId=?').get(projectId, id))
    if (!now) return refuse('not-found')
    if (now.revision !== base) return refuse('stale')
    const next = base + 1
    addRevision(db, id, next, title ?? now.title, content, at)
    db.prepare('UPDATE contexts SET revision=? WHERE contextId=?').run(next, id)
    return read(db, projectId, id)
  })
}

function revision(db: DatabaseSync, { projectId, id, revision }: Op<'revision'>) {
  const found = db
    .prepare(
      'SELECT r.contextId AS id,r.revision,r.generation,r.origin,r.title,r.content,r.created FROM revisions r ' +
        'JOIN contexts c USING(contextId) WHERE c.projectId=? AND r.contextId=? AND r.revision=?'
    )
    .get(projectId, id, revision)
  return found ?? refuse('not-found')
}

function execute(db: DatabaseSync, request: Exclude<WorkContextRequest, { op: 'close' }>) {
  switch (request.op) {
    case 'bind':
      return bind(db, request.facts, request.at)
    case 'list':
      return list(db, request.projectId)
    case 'create':
      return create(db, request)
    case 'read':
      return read(db, request.projectId, request.id)
    case 'revision':
      return revision(db, request)
    case 'update':
      return update(db, request)
  }
}

/** Eine Verbindung je Arbeits-Thread; nach gescheitertem Öffnen versucht die nächste Anfrage es erneut. */
export function workContextDatabase(path: string) {
  let connection: DatabaseSync | undefined
  return (request: WorkContextRequest): unknown => {
    if (request.op === 'close') {
      connection?.close()
      connection = undefined
      return true
    }
    try {
      if (!connection) {
        const opened = openStore(path)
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
