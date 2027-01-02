import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, readdir, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { inboxJournal } from '@src/main/adapters/app-data/inbox-journal'
import { loadDeliveryJournal, type DeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import { DeliveryEngine } from '@src/main/agent-inbox/delivery-engine'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fixtureRuntime, message, snapshot, uid } from './delivery-fixture'

const root = absolutePath(join(tmpdir(), 'minimap-migration'))
const path = `.minimap/chats/${uid(900)}`
const first = `${path}/${uid(1)}.md`
const thread = `---
schema_version: 1
id: ${uid(900)}
title: Review
created_at: 2026-12-11T00:00:00Z
created_by: human:owner
participants: [human:owner, agent:architekt]
fremdes_feld: unbedingt erhalten
---
`
const question = `---
schema_version: 1
id: ${uid(1)}
thread_id: ${uid(900)}
created_at: 2026-12-11T00:01:00Z
from: agent:architekt
to: [human:owner]
kind: question
correlation_id: ${uid(1)}
expects_response: true
---
Wie geht es weiter?
`
function fixture(text = question) {
  return memoryFiles({ [`${path}/thread.md`]: thread, [first]: text })
}

describe('V2-Migration der Inbox', () => {
  let dir: string
  let engine: DeliveryEngine
  let journal: DeliveryJournal
  const load = () =>
    loadDeliveryJournal(
      inboxJournal((...names) => absolutePath(join(dir, ...names))),
      root
    )

  async function start() {
    const result = await load()
    if ('reason' in result) throw new Error(result.reason)
    journal = result
    engine = new DeliveryEngine(root, journal, fixtureRuntime(), () => undefined)
    await engine.initialize()
  }

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'minimap-migration-'))
    await start()
  })
  afterEach(async () => {
    await engine.close()
    await rm(dir, { recursive: true, force: true })
  })

  async function preview() {
    const result = await engine.migrate(fixture(), { action: 'preview' })
    if (!('token' in result)) throw new Error('Vorschau fehlt')
    return result.token
  }

  it('lässt Abbruch und einen geänderten Bestand ohne Sicherung oder Schreibzugriff', async () => {
    const token = await preview()
    expect(await engine.migrate(fixture(), { action: 'abort', token })).toEqual({ state: 'aborted' })
    expect(await engine.migrate(fixture(), { action: 'confirm', token })).toEqual({ reason: 'stale' })
    const next = await preview()
    expect(await engine.migrate(fixture(question + 'Neu'), { action: 'confirm', token: next })).toEqual({
      reason: 'stale'
    })
    expect(await readdir(join(dir, 'agent-inbox'))).toHaveLength(1)
  })

  it('erkennt unbekannte Versionen und doppelte Schlüssel vor der Sicherung', async () => {
    expect(
      await engine.migrate(fixture(question.replace('schema_version: 1', 'schema_version: 8')), { action: 'preview' })
    ).toEqual({ reason: 'unsupported-version' })
    expect(
      await engine.migrate(fixture(question.replace('kind: question', 'kind: question\nkind: response')), {
        action: 'preview'
      })
    ).toEqual({ reason: 'invalid' })
  })

  it('sichert den Altbestand, behält die Frage offen und setzt nach Neustart ohne neue Zustellung fort', async () => {
    const files = fixture()
    expect(await engine.migrate(files, { action: 'preview' })).toMatchObject({
      state: 'preview',
      threads: 1,
      messages: 1,
      openQuestions: [uid(1)],
      missingJournal: true
    })
    const token = await preview()
    expect(await engine.migrate(files, { action: 'confirm', token })).toEqual({ state: 'migrated', token })
    expect(await files.readText(root, entryPath(first))).toMatchObject({ text: question })
    const backup = await readFile(join(dir, 'agent-inbox', 'backups', token + '.json'), 'utf8')
    expect(backup).toContain('unbedingt erhalten')
    expect(backup).toContain('Wie geht es weiter?')
    await engine.close()
    await start()
    expect(await engine.migrate(files, { action: 'confirm', token })).toEqual({ state: 'migrated', token })
    engine.resume()
    await engine.observe(snapshot([message(1)]))
    expect(journal.deliveries.size).toBe(0)
    expect(await journal.append({ pausedThreads: [uid(900)] })).toBe(true)
    await engine.close()
    await start()
    expect(journal.pausedThreads).toEqual([uid(900)])
  })

  it('überschreibt keine fremde Sicherung und ändert bei Fehlern das Journal nicht', async () => {
    const token = await preview()
    const folder = join(dir, 'agent-inbox', 'backups')
    await mkdir(folder)
    const file = join(folder, token + '.json')
    await writeFile(file, 'Fremder Inhalt')
    expect(await engine.migrate(fixture(), { action: 'confirm', token })).toEqual({ reason: 'backup-failed' })
    expect(await readFile(file, 'utf8')).toBe('Fremder Inhalt')
    expect(journal.empty).toBe(true)
  })

  it('nimmt mit der nächsten Sicherung Entwürfe mit, auch die älterer Fassungen, und sonst nichts', async () => {
    const token = await preview()
    const folder = join(dir, 'agent-inbox', 'backups')
    await mkdir(folder)
    const long = new Date(Date.now() - 2 * 60 * 60_000)
    const [old, named, foreign, young] = [`${uid(1)}.tmp`, `${token}.json.${uid(2)}`, 'notiz.tmp', `${uid(3)}.tmp`]
    for (const name of [old, named, foreign, young]) await writeFile(join(folder, name), question)
    for (const name of [old, named, foreign]) await utimes(join(folder, name), long, long)
    expect(await journal.backup(token, [{ entry: first, text: question }])).toBe(true)
    expect((await readdir(folder)).toSorted()).toEqual([foreign, young, `${token}.json`].toSorted())
  })

  it('verwendet nach unterbrochener Bestätigung die passende Sicherung genau einmal', async () => {
    const token = await preview()
    const docs = [
      { entry: first, text: question },
      { entry: path + '/thread.md', text: thread }
    ]
    expect(await journal.backup(token, docs)).toBe(true)
    await engine.close()
    await start()
    expect(await preview()).toBe(token)
    const apply = () => engine.migrate(fixture(), { action: 'confirm', token })
    const done = { state: 'migrated', token }
    expect(await Promise.all([apply(), apply()])).toEqual([done, done])
    const file = join(dir, 'agent-inbox', createHash('sha256').update(root).digest('hex') + '.jsonl')
    expect((await readFile(file, 'utf8')).trim().split('\n')).toHaveLength(1)
    expect(await engine.migrate(fixture(), { action: 'confirm', token: '1'.repeat(64) })).toEqual({ reason: 'stale' })
  })

  it('erkennt ein nach der Vorschau geändertes Journal', async () => {
    const token = await preview()
    await journal.append({ pausedThreads: [uid(900)] })
    expect(await engine.migrate(fixture(), { action: 'confirm', token })).toEqual({ reason: 'stale' })
  })

  it('lehnt einen manipulierten Alteintrag beim Wiederanlauf ab', async () => {
    await journal.append({ pausedThreads: [uid(900)] })
    const token = await preview()
    expect(await engine.migrate(fixture(), { action: 'confirm', token })).toEqual({ state: 'migrated', token })
    await engine.close()
    const file = join(dir, 'agent-inbox', createHash('sha256').update(root).digest('hex') + '.jsonl')
    await writeFile(file, (await readFile(file, 'utf8')).replace(uid(900), uid(901)))
    expect(await load()).toEqual({ reason: 'damaged' })
    await writeFile(file, '')
    await start()
  })
})
