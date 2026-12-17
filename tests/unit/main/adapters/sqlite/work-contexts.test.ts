import { createHash } from 'node:crypto'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { workContextClient, type WorkContextStore } from '@src/main/ports/work-context-store'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { createSqliteWorkContexts } from '@src/main/adapters/sqlite/work-contexts'
import type { CheckoutFacts } from '@src/shared/work-contexts/binding'

vi.mock('@src/main/adapters/sqlite/work-context-worker?modulePath', () => ({ default: '' }))

const main: CheckoutFacts = { kind: 'git', path: '/a/main', folder: 'f-a', anchor: 'g-a', anchorPath: '/a/main/.git' }
const linked: CheckoutFacts = { ...main, path: '/a/wt', folder: 'f-wt' }
const clone: CheckoutFacts = { kind: 'git', path: '/b/main', folder: 'f-b', anchor: 'g-b', anchorPath: '/b/main/.git' }
const draft = { title: 'Release vorbereiten', content: '# Ziel\n' }

function storeAt(path: string, clock = { now: 1000 }): WorkContextStore {
  const execute = workContextDatabase(path)
  return workContextClient(
    async (request) => execute(structuredClone(request)),
    () => clock.now++
  )
}
async function project(store: WorkContextStore, facts: CheckoutFacts) {
  const bound = await store.bind(facts)
  if (!('value' in bound) || bound.value.kind !== 'bound') throw new Error('nicht gebunden')
  return bound.value
}
async function created(store: WorkContextStore, projectId: string, title = draft.title) {
  const made = await store.create(projectId, { ...draft, title })
  if (!('value' in made)) throw new Error(made.reason)
  return made.value
}

describe.each(['Datei', 'Arbeitsspeicher'])('Bestand der Arbeitsstände (%s)', (backend) => {
  let directory: string
  let store: WorkContextStore
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'minimap-work-contexts-'))
    store = storeAt(backend === 'Datei' ? join(directory, 'work-contexts.sqlite') : ':memory:')
  })
  afterEach(async () => {
    await store.close()
    await rm(directory, { force: true, recursive: true })
  })

  it('gibt gleich benannten Ständen in zwei Projekten und im selben Projekt getrennte, stabile IDs', async () => {
    const a = await project(store, main)
    const b = await project(store, clone)
    expect(a.projectId).not.toBe(b.projectId)
    const first = await created(store, a.projectId)
    const second = await created(store, a.projectId)
    const other = await created(store, b.projectId)
    expect(new Set([first.id, second.id, other.id]).size).toBe(3)
    expect(await store.list(a.projectId)).toEqual({
      value: [first, second].map(({ content: _content, ...summary }) => summary)
    })
    expect(await store.read(a.projectId, other.id)).toEqual({ reason: 'not-found' })
    expect(await store.read(b.projectId, other.id)).toEqual({ value: other })
  })
  it('teilt den Bestand mit verknüpften Worktrees und trennt unabhängige Klone', async () => {
    const a = await project(store, main)
    const wt = await project(store, linked)
    expect(wt.projectId).toBe(a.projectId)
    expect(wt.checkoutId).not.toBe(a.checkoutId)
    expect(await project(store, main)).toEqual(a)
    const shared = await created(store, wt.projectId)
    expect(await store.read(a.projectId, shared.id)).toEqual({ value: shared })
    expect((await project(store, clone)).projectId).not.toBe(a.projectId)
  })
  it('verbindet bei unklarem Umzug, neu belegtem Pfad oder unlesbarem Git nichts', async () => {
    await project(store, main)
    expect(await store.bind({ ...main, path: '/c/umgezogen' })).toEqual({ value: { kind: 'unclear', cause: 'moved' } })
    expect(await store.bind({ ...clone, path: main.path })).toEqual({
      value: { kind: 'unclear', cause: 'path-reused' }
    })
    const repoMoved = { ...linked, anchorPath: '/c/main/.git' }
    expect(await store.bind(repoMoved)).toEqual({ value: { kind: 'unclear', cause: 'moved' } })
    expect(await store.bind({ kind: 'unreadable' })).toEqual({ value: { kind: 'unclear', cause: 'unreadable' } })
    // Nichts davon hat eine Bindung angelegt: Der Worktree am alten Ort tritt weiter regulär bei.
    expect((await project(store, linked)).projectId).toBe((await project(store, main)).projectId)
  })
  it('hängt Änderungen als neue Revision an und lässt die erste unverändert', async () => {
    const { projectId } = await project(store, main)
    const first = await created(store, projectId)
    expect(first).toMatchObject({ revision: 1, created: first.updated })
    const changed = await store.update(projectId, first.id, { base: 1, content: 'neu' })
    expect(changed).toEqual({ value: { ...first, revision: 2, content: 'neu', updated: expect.any(Number) } })
    expect(await store.update(projectId, first.id, { base: 1, content: 'verloren' })).toEqual({ reason: 'stale' })
    const renamed = await store.update(projectId, first.id, { base: 2, title: ' Umbenannt ', content: 'neu' })
    expect(renamed).toMatchObject({ value: { title: 'Umbenannt', revision: 3 } })
    const initial = await store.revision(projectId, first.id, 1)
    expect(initial).toEqual({
      value: {
        id: first.id,
        revision: 1,
        generation: expect.any(Number),
        origin: 'user',
        ...draft,
        created: first.created
      }
    })
    expect(await store.revision(projectId, first.id, 4)).toEqual({ reason: 'not-found' })
    expect(await store.update(projectId, crypto.randomUUID(), { base: 1, content: '' })).toEqual({
      reason: 'not-found'
    })
  })
  it('erhöht die Bestandsgeneration mit jeder schreibenden Transaktion', async () => {
    const { projectId } = await project(store, main)
    const { id } = await created(store, projectId)
    await store.update(projectId, id, { base: 1, content: 'zwei' })
    const one = await store.revision(projectId, id, 1)
    const two = await store.revision(projectId, id, 2)
    expect('value' in one && 'value' in two && two.value.generation > one.value.generation).toBe(true)
  })
  it('weist ungültige Eingaben mit Grund ab, ohne zu schreiben', async () => {
    const { projectId } = await project(store, main)
    const invalid = { reason: 'invalid' }
    expect(await store.create(projectId, { title: '  ', content: '' })).toEqual(invalid)
    expect(await store.create(projectId, { title: 'a\0b', content: '' })).toEqual(invalid)
    expect(await store.create(projectId, { title: 'x'.repeat(201), content: '' })).toEqual(invalid)
    expect(await store.create(projectId, { title: 'x', content: 'y'.repeat(1_000_001) })).toEqual(invalid)
    expect(await store.create('kein-projekt', draft)).toEqual(invalid)
    expect(await store.create(crypto.randomUUID(), draft)).toEqual({ reason: 'not-found' })
    expect(await store.read(projectId, '../x')).toEqual(invalid)
    expect(await store.revision(projectId, crypto.randomUUID(), 0)).toEqual(invalid)
    expect(await store.update(projectId, crypto.randomUUID(), { base: 1, title: '', content: '' })).toEqual(invalid)
    expect(await store.update(projectId, crypto.randomUUID(), { base: 0.5, content: '' })).toEqual(invalid)
    expect(await store.bind({ ...main, path: '' })).toEqual(invalid)
    expect(await store.list('*')).toEqual(invalid)
    expect(await store.list(projectId)).toEqual({ value: [] })
  })
})

describe('Bestand der Arbeitsstände als Datei', () => {
  let directory: string
  let path: string
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'minimap-work-contexts-'))
    path = join(directory, 'work-contexts.sqlite')
  })
  afterEach(() => rm(directory, { force: true, recursive: true }))

  async function seeded() {
    const store = storeAt(path)
    const { projectId } = await project(store, main)
    const first = await created(store, projectId)
    await store.update(projectId, first.id, { base: 1, content: 'später' })
    expect(await store.close()).toEqual({ value: true })
    return { projectId, first }
  }
  const fingerprint = async () => ({
    files: (await readdir(directory)).sort(),
    hash: createHash('sha256')
      .update(await readFile(path))
      .digest('hex')
  })

  it('zeigt nach Neustart den aktuellen Inhalt und die erste Revision', async () => {
    const { projectId, first } = await seeded()
    const reopened = storeAt(path)
    expect(await reopened.read(projectId, first.id)).toMatchObject({ value: { revision: 2, content: 'später' } })
    expect(await reopened.revision(projectId, first.id, 1)).toMatchObject({ value: { content: draft.content } })
    expect(await project(reopened, main)).toMatchObject({ projectId })
    await reopened.close()
  })
  it('lässt einen Bestand einer neueren Fassung Byte für Byte unverändert', async () => {
    const { projectId, first } = await seeded()
    const newer = new DatabaseSync(path)
    newer.exec('PRAGMA user_version=2')
    newer.close()
    const before = await fingerprint()
    const store = storeAt(path)
    const refused = { reason: 'unsupported-version' }
    expect(await store.bind(clone)).toEqual(refused)
    expect(await store.create(projectId, draft)).toEqual(refused)
    expect(await store.update(projectId, first.id, { base: 2, content: 'überschrieben' })).toEqual(refused)
    await store.close()
    expect(await fingerprint()).toEqual(before)
  })
  it('unterscheidet beschädigte Dateien, fremde Schemata und ungültige Zeilen', async () => {
    await writeFile(path, 'Das ist keine SQLite-Datenbank.')
    expect(await storeAt(path).list(crypto.randomUUID())).toEqual({ reason: 'corrupt' })
    await rm(path)
    const { projectId, first } = await seeded()
    const edit = new DatabaseSync(path)
    edit.exec("UPDATE revisions SET origin='fremd' WHERE revision=1")
    edit.close()
    const store = storeAt(path)
    expect(await store.revision(projectId, first.id, 1)).toEqual({ reason: 'corrupt' })
    await store.close()
    const damaged = new DatabaseSync(path)
    damaged.exec('DROP INDEX contexts_by_project')
    damaged.close()
    expect(await storeAt(path).read(projectId, first.id)).toEqual({ reason: 'corrupt' })
  })
  it('meldet eine belegte Schreibsperre als busy', async () => {
    const { projectId } = await seeded()
    const other = new DatabaseSync(path)
    try {
      other.exec('BEGIN IMMEDIATE')
      const store = storeAt(path)
      expect(await store.create(projectId, draft)).toEqual({ reason: 'busy' })
      other.exec('ROLLBACK')
      expect(await store.create(projectId, draft)).toMatchObject({ value: { revision: 1 } })
      await store.close()
    } finally {
      other.close()
    }
  })
  it('antwortet ohne startbaren Arbeits-Thread mit storage', async () => {
    const store = createSqliteWorkContexts(path, join(directory, 'fehlt.mjs'))
    expect(await store.list(crypto.randomUUID())).toEqual({ reason: 'storage' })
  })
})
