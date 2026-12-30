/** Eine gelöschte Session verliert im Bestand der Arbeitsstände Beziehungen und Freigaben (remote-control/382). */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SCHEMA_STEPS } from '@src/main/adapters/sqlite/work-context-schema'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import type { CheckoutFacts } from '@src/shared/work-contexts/binding'
import { legacyStore } from './legacy-store'

const facts = {
  kind: 'git',
  path: '/a/main',
  folder: 'f-a',
  anchor: 'g-a',
  anchorPath: '/a/main/.git'
} satisfies CheckoutFacts
let folder: string
beforeEach(() => (folder = mkdtempSync(join(tmpdir(), 'arbeitsstand-session-'))))
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const forget = (...sessions: string[]) => ({ op: 'forget-sessions' as const, sessions, at: 9_000 })

/** Zu beiden Sessions je eine Zeile in jeder Tabelle, die eine Session nennt. */
function fill(path: string, projectId: string, id: string) {
  const db = new DatabaseSync(path)
  const run = (sql: string, ...values: (string | number | null)[]) => db.prepare(sql).run(...values)
  for (const session of ['weg', 'bleibt']) {
    run("INSERT INTO session_links VALUES(?,?,1,'write',NULL,NULL,'codex','one',1,1)", session, id)
    run("INSERT INTO session_sources VALUES(?,?,?,'latest',NULL,NULL,1,1)", projectId, session, id)
    run("INSERT INTO context_uses VALUES(?,'c1',?,1,'sent',NULL,1)", session, id)
    for (const use of ['target', 'source'])
      run(
        "INSERT INTO grants VALUES(?,?,'context',?,?,'codex','codex','one',1,NULL)",
        `${session}-${use}`,
        id,
        use,
        session
      )
    run("INSERT INTO derivations VALUES(?,?,'handoff','Text',NULL,NULL,NULL,1)", `d-${session}`, id)
    run(
      "INSERT INTO continuations VALUES(?,?,?,?,'x','alt','codex','one',1,NULL,NULL,NULL,NULL,NULL)",
      ...[session, projectId, id, `d-${session}`]
    )
    for (const state of ['open', 'accepted'])
      run(
        "INSERT INTO suggestions VALUES(?,?,'o','e','notes','{}',1,?,'codex','codex','one',1,?,NULL,NULL)",
        ...[`${session}-${state}`, id, session, state]
      )
  }
  db.close()
}
function left(path: string) {
  const db = new DatabaseSync(path)
  const rows = (sql: string) =>
    db
      .prepare(sql)
      .all()
      .map((row) => Object.values(row).join(' '))
      .toSorted()
  const generation = rows('SELECT generation FROM store')
  const found = {
    links: rows('SELECT session FROM session_links'),
    sources: rows('SELECT session FROM session_sources'),
    uses: rows('SELECT session FROM context_uses'),
    continuations: rows('SELECT session FROM continuations'),
    derivations: rows('SELECT derivationId FROM derivations'),
    suggestions: rows('SELECT suggestionId FROM suggestions'),
    grants: rows('SELECT grantId, revoked FROM grants')
  }
  db.close()
  return { found, generation }
}

describe('Gelöschte Sessions', { timeout: 30_000 }, () => {
  it.each([
    ['dieser Fassung', SCHEMA_STEPS.length],
    ['einer älteren Fassung', SCHEMA_STEPS.length - 1]
  ])('verlieren in einem Bestand %s ihre Beziehungen; Belege und andere Sessions bleiben', (_, steps) => {
    const path = join(folder, 'work-contexts.sqlite')
    const { projectId, id } = legacyStore(path, SCHEMA_STEPS.slice(0, steps), facts, [])
    fill(path, projectId, id)
    const send = workContextDatabase(path)
    expect(send(forget('weg', 'unbekannt'))).toBe(true)
    const first = left(path)
    expect(first.found).toEqual({
      links: ['bleibt'],
      sources: ['bleibt'],
      uses: ['bleibt', 'weg'],
      continuations: ['bleibt'],
      derivations: ['d-bleibt'],
      suggestions: ['bleibt-accepted', 'bleibt-open', 'weg-accepted'],
      grants: ['bleibt-source ', 'bleibt-target ', 'weg-source 9000', 'weg-target 9000']
    })
    // Ein zweites Mal ändert nichts, auch nicht die Zeit des Widerrufs.
    expect(send({ ...forget('weg'), at: 10_000 })).toBe(true)
    expect(left(path)).toEqual(first)
    send({ op: 'close' })
  })

  it('behalten nach einer Rücksicherung keine Freigabe', () => {
    const path = join(folder, 'work-contexts.sqlite')
    const { projectId, id } = legacyStore(path, SCHEMA_STEPS, facts, [])
    fill(path, projectId, id)
    const send = workContextDatabase(path)
    send(forget('weg'))
    send({ op: 'close' })
    const db = new DatabaseSync(path)
    db.exec('UPDATE grants SET revoked=NULL; UPDATE store SET generation=0')
    db.close()
    const again = workContextDatabase(path)
    again({ op: 'store-info' })
    again({ op: 'close' })
    expect(left(path).found.grants.filter((row) => row.startsWith('weg-'))).toEqual([
      expect.stringMatching(/^weg-source \d+$/),
      expect.stringMatching(/^weg-target \d+$/)
    ])
  })
})
