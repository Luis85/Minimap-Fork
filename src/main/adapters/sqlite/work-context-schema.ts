/**
 * Schema und Öffnen des Bestands der Arbeitsstände (Ticket 49). Die Fassung steht in
 * `user_version`. Eine neuere Fassung bleibt Byte für Byte unberührt: Die Prüfung liest
 * zuerst den Kopf der Datei, vor jeder Verbindung, Transaktion und dem Wechsel der
 * Journalbetriebsart (Forschung 47, wie `prepareVersion` in `worker.ts`).
 */
import { randomUUID } from 'node:crypto'
import { closeSync, openSync, readSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import * as v from 'valibot'
import type { WorkContextReason } from '../../../shared/work-contexts/model'

/**
 * Fassung 1. Revisionen bleiben unverändert; der Stand nennt seine aktuelle. Lebenszyklus,
 * Verknüpfungen, Abschnitte, Rechte und Konflikte kommen als weitere Fassungen dazu.
 */
const tables = [
  'CREATE TABLE store(singleton INTEGER PRIMARY KEY CHECK(singleton=1),storeId TEXT NOT NULL,generation INTEGER NOT NULL) STRICT',
  'CREATE TABLE projects(projectId TEXT PRIMARY KEY,kind TEXT NOT NULL,anchor TEXT NOT NULL UNIQUE,anchorPath TEXT NOT NULL,created INTEGER NOT NULL) STRICT',
  'CREATE TABLE checkouts(checkoutId TEXT PRIMARY KEY,projectId TEXT NOT NULL REFERENCES projects,path TEXT NOT NULL UNIQUE,folder TEXT NOT NULL UNIQUE,confirmed INTEGER NOT NULL) STRICT',
  'CREATE TABLE contexts(contextId TEXT PRIMARY KEY,projectId TEXT NOT NULL REFERENCES projects,revision INTEGER NOT NULL,created INTEGER NOT NULL) STRICT',
  'CREATE TABLE revisions(contextId TEXT NOT NULL REFERENCES contexts,revision INTEGER NOT NULL,generation INTEGER NOT NULL,origin TEXT NOT NULL,title TEXT NOT NULL,content TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(contextId,revision)) STRICT',
  'CREATE INDEX contexts_by_project ON contexts(projectId)'
]

/**
 * Schritte von Fassung n auf n + 1, Index n - 1, jeder in derselben Transaktion wie das
 * Hochzählen der Fassung. Die aktuelle Fassung ist 1 plus die Zahl der Schritte.
 */
const migrations: readonly (readonly string[])[] = []
export const SCHEMA_VERSION = 1 + migrations.length

const codes: Partial<Record<number, WorkContextReason>> = {
  1: 'corrupt',
  5: 'busy',
  6: 'busy',
  11: 'corrupt',
  26: 'corrupt'
}
/** Der Grund zu einem Fehler von SQLite; die erweiterten Codes stehen in den oberen Bits. */
export function failureOf(error: unknown): WorkContextReason {
  const read = v.safeParse(v.object({ errcode: v.number() }), error)
  return (read.success && codes[read.output.errcode & 0xff]) || 'storage'
}

type Opened = { db: DatabaseSync } | { reason: WorkContextReason }

function versionOf(db: DatabaseSync): number | undefined {
  const version = db.prepare('PRAGMA user_version').get()?.['user_version']
  return typeof version === 'number' && version >= 0 ? version : undefined
}

const MAGIC = 'SQLite format 3\0'
/**
 * Liest die Fassung aus dem Kopf der Datei, ohne SQLite: Selbst eine nur lesende Verbindung
 * legt bei WAL `-shm` und `-wal` an. Fehlt die Datei oder ist sie leer, `undefined`.
 * Restrisiko: Eine neuere Fassung, die abstürzte, kann ihre Fassung noch im WAL tragen;
 * dann weist erst `prepare` ab.
 */
function probe(path: string): WorkContextReason | undefined {
  let head: Buffer
  try {
    head = readFileHead(path)
  } catch (error) {
    return v.is(v.object({ code: v.literal('ENOENT') }), error) ? undefined : 'storage'
  }
  if (head.length === 0) return undefined
  if (head.length < 100 || head.toString('latin1', 0, MAGIC.length) !== MAGIC) return 'corrupt'
  return head.readUInt32BE(60) > SCHEMA_VERSION ? 'unsupported-version' : undefined
}

function readFileHead(path: string) {
  const handle = openSync(path, 'r')
  try {
    const head = Buffer.alloc(100)
    return head.subarray(0, readSync(handle, head, 0, head.length, 0))
  } finally {
    closeSync(handle)
  }
}

function inTransaction(db: DatabaseSync, work: () => WorkContextReason | undefined) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const failure = work()
    if (!failure) db.exec('COMMIT')
    return failure
  } finally {
    if (db.isTransaction) db.exec('ROLLBACK')
  }
}

function upgrade(db: DatabaseSync): WorkContextReason | undefined {
  return inTransaction(db, () => {
    const version = versionOf(db)
    if (version === undefined) return 'corrupt'
    if (version > SCHEMA_VERSION) return 'unsupported-version'
    if (version === 0) {
      if (db.prepare('SELECT 1 FROM sqlite_schema').get()) return 'corrupt'
      for (const sql of tables) db.exec(sql)
      db.prepare('INSERT INTO store VALUES(1,?,0)').run(randomUUID())
    } else {
      for (const step of migrations.slice(version - 1)) for (const sql of step) db.exec(sql)
    }
    db.exec(`PRAGMA user_version=${SCHEMA_VERSION}`)
    return undefined
  })
}

/** Auch eine Datei mit der richtigen Fassung kann fremde oder fehlende Tabellen haben. */
function intact(db: DatabaseSync) {
  const compact = (sql: unknown) => (typeof sql === 'string' ? sql.replace(/\s+/gu, ' ').trim() : '')
  const found = db.prepare('SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY sql').all()
  const expected = tables.map(compact).sort()
  return (
    found.map(({ sql }) => compact(sql)).join('\n') === expected.join('\n') && !!db.prepare('SELECT 1 FROM store').get()
  )
}

function prepare(db: DatabaseSync, memory: boolean): WorkContextReason | undefined {
  const version = versionOf(db)
  if (version === undefined) return 'corrupt'
  if (version > SCHEMA_VERSION) return 'unsupported-version'
  if (db.prepare('PRAGMA quick_check').get()?.['quick_check'] !== 'ok') return 'corrupt'
  if (version < SCHEMA_VERSION) {
    const failure = upgrade(db)
    if (failure) return failure
  }
  if (!intact(db) || db.prepare('PRAGMA foreign_key_check').get()) return 'corrupt'
  if (!memory) db.exec('PRAGMA journal_mode=WAL')
  return undefined
}

/** Öffnet den Bestand, legt ihn bei Bedarf an oder hebt ihn auf die aktuelle Fassung. */
export function openStore(path: string): Opened {
  const memory = path === ':memory:'
  const refused = memory ? undefined : probe(path)
  if (refused) return { reason: refused }
  let db: DatabaseSync | undefined
  try {
    db = new DatabaseSync(path, { timeout: 150 })
    const failure = prepare(db, memory)
    if (!failure) return { db }
    db.close()
    return { reason: failure }
  } catch (error) {
    db?.close()
    return { reason: failureOf(error) }
  }
}
