/** Eine verspätete Inhaltsantwort ändert weder Archiv noch Auswahl (native-agent-sessions/121). */
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { useWorkContextLifecycleStore } from '@src/renderer/src/stores/work-context-lifecycle'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import { deferred } from '@tests/support/deferred'
import { workContextStock } from '@tests/support/work-context-stock'
import { fakeApi } from '../../../api-module'

const { workContexts } = contract

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})
afterEach(() => vi.useRealTimers())

async function setup() {
  const { id: a, store, projectId, current, provenance } = await workContextStock()
  const another = await store.create(projectId, {
    operationId: crypto.randomUUID(),
    title: 'B',
    entries: [],
    provenance
  })
  if ('reason' in another) throw new Error(another.reason)
  const b = another.value.id
  const api = fakeApi()
  const contexts = useWorkContextsStore()
  const lifecycle = useWorkContextLifecycleStore()
  api.answer(workContexts.read, ({ id }) => store.read(projectId, id))
  api.answer(workContexts.list, () => store.list(projectId))
  api.answer(workContexts.archive, () => store.list(projectId, undefined, true))
  api.answer(workContexts.setState, ({ id, action }) => store.setState(projectId, id, action))
  await contexts.load()
  await contexts.open(a)
  const rename = (base: number, title: string) =>
    store.update(projectId, a, { operationId: crypto.randomUUID(), base, title, changes: [], provenance })
  return { a, b, contexts, lifecycle, api, store, projectId, provenance, current, rename }
}

it.each([2, 3])(
  'eine alte Bestätigung stellt den archivierten Stand der Revision %i nicht wieder her',
  async (revision) => {
    const { a, b, contexts, lifecycle, api, store, projectId, provenance, current, rename } = await setup()
    const drafts = useWorkContextDraftsStore()
    const written = deferred<void>()
    const release = deferred<void>()
    api.answer(workContexts.update, async ({ id, ...change }) => {
      const reply = await store.update(projectId, id, { ...change, provenance })
      written.resolve()
      await release.promise
      return reply
    })
    drafts.rename(a, 1, 'A')
    const saving = drafts.commit(a)
    await written.promise
    if (revision === 3) expect(await rename(2, 'F')).toMatchObject({ value: { revision } })
    expect(await lifecycle.setState(a, 'archive')).toBe(true)
    await contexts.open(b)
    release.resolve()
    expect(await saving).toMatchObject({ id: a, revision: 2 })
    expect(drafts.drafts[a]).toBeUndefined()
    expect(contexts.current?.id).toBe(b)
    expect(contexts.contexts.map(({ id }) => id)).toEqual([b])
    expect(contexts.archivedIds).toEqual([a])
    expect(await current()).toMatchObject({ revision, state: 'archived' })
    expect(await lifecycle.setState(a, 'restore')).toBe(true)
    expect(contexts.archivedIds).toEqual([])
    expect(contexts.contexts.find(({ id }) => id === a)).toMatchObject({ revision })
    expect(contexts.current?.id).toBe(b)
  }
)

it('der alte Leseauftrag löscht den Hinweis aus dem Archiv nicht, während die aktive Liste noch fehlt', async () => {
  const { a, b, contexts, lifecycle, api, store, projectId, rename } = await setup()
  expect(await rename(1, 'F')).toMatchObject({ value: { revision: 2 } })
  const release = deferred<void>()
  const read = deferred<void>()
  api.answer(workContexts.read, async ({ id }) => {
    const reply = await store.read(projectId, id)
    if (id === a) {
      read.resolve()
      await release.promise
    }
    return reply
  })
  contexts.follow()
  api.emit('workContexts.changed', { id: a, revision: 2 })
  await read.promise
  await contexts.open(b)
  expect(await store.setState(projectId, a, 'archive')).toMatchObject({ value: { state: 'archived' } })
  await lifecycle.loadArchive()
  release.resolve()
  await vi.advanceTimersByTimeAsync(0)
  await contexts.load()
  expect(contexts.archivedIds).toEqual([a])
  expect(contexts.exists(a)).toBe(true)
  expect(contexts.current?.id).toBe(b)
  expect(contexts.contexts.map(({ id }) => id)).toEqual([b])
})

it('eine Archivmeldung zu A während des Öffnens von B übernimmt die Auswahl nicht', async () => {
  const { a, b, contexts, lifecycle, api, store, projectId } = await setup()
  const release = deferred<void>()
  lifecycle.follow()
  api.answer(workContexts.read, async ({ id }) => {
    if (id === b) await release.promise
    return store.read(projectId, id)
  })
  const opening = contexts.open(b)
  expect(await store.setState(projectId, a, 'archive')).toMatchObject({ value: { state: 'archived' } })
  api.emit('workContexts.lifecycleChanged', { id: a, at: 1 })
  await vi.advanceTimersByTimeAsync(0)
  release.resolve()
  await opening
  expect(contexts.current?.id).toBe(b)
  expect(contexts.archivedIds).toEqual([a])
})

it('alte Antworten beider Listen machen ein ausdrückliches Wiederherstellen nicht rückgängig', async () => {
  const { a, contexts, lifecycle, api, store, projectId } = await setup()
  expect(await lifecycle.setState(a, 'archive')).toBe(true)
  await lifecycle.loadArchive()
  const before = await store.list(projectId)
  const archive = await store.list(projectId, undefined, true)
  const release = deferred<void>()
  api.answer(workContexts.list, async () => {
    await release.promise
    return before
  })
  api.answer(workContexts.archive, async () => {
    await release.promise
    return archive
  })
  const loading = Promise.all([contexts.load(), lifecycle.loadArchive()])
  expect(await lifecycle.setState(a, 'restore')).toBe(true)
  release.resolve()
  await loading
  expect(contexts.current?.state).toBe('active')
  expect(contexts.contexts.some(({ id }) => id === a)).toBe(true)
  expect(contexts.archivedIds).toEqual([])
  expect(lifecycle.archived).toEqual([])
})

it.each([
  { shown: true, ownEvent: true },
  { shown: true, ownEvent: false },
  { shown: false, ownEvent: false }
])('A wiederherstellen erhält B aus der laufenden Archivantwort ($shown, $ownEvent)', async ({ shown, ownEvent }) => {
  const { a, b, contexts, lifecycle, api, store, projectId } = await setup()
  expect(await lifecycle.setState(a, 'archive')).toBe(true)
  if (shown) await lifecycle.loadArchive()
  lifecycle.follow()
  const release = deferred<void>()
  const captured = deferred<void>()
  api.answer(workContexts.archive, async () => {
    const reply = await store.list(projectId, undefined, true)
    captured.resolve()
    await release.promise
    return reply
  })
  expect(await store.setState(projectId, b, 'archive')).toMatchObject({ value: { state: 'archived' } })
  api.emit('workContexts.lifecycleChanged', { id: b, at: 1 })
  await captured.promise
  await vi.advanceTimersByTimeAsync(0)
  expect(contexts.contexts).toEqual([])
  if (ownEvent)
    api.answer(workContexts.setState, async ({ id, action }) => {
      const reply = await store.setState(projectId, id, action)
      api.emit('workContexts.lifecycleChanged', { id, at: 2 })
      return reply
    })
  expect(await lifecycle.setState(a, 'restore')).toBe(true)
  release.resolve()
  await vi.advanceTimersByTimeAsync(0)
  expect(contexts.contexts.map(({ id }) => id)).toEqual([a])
  expect(contexts.archivedIds).toEqual([b])
  expect(contexts.exists(b)).toBe(true)
  expect(lifecycle.archived.map(({ id }) => id)).toEqual(shown ? [b] : [])
})

it('auch eine Meldung beim ersten Öffnen des Archivs lädt die vollständigen Zeilen', async () => {
  const { a, b, lifecycle, api, store, projectId } = await setup()
  expect(await store.setState(projectId, a, 'archive')).toMatchObject({ value: { state: 'archived' } })
  const release = deferred<void>()
  const archive = () => store.list(projectId, undefined, true)
  api.answer(workContexts.archive, async () => {
    api.answer(workContexts.archive, archive)
    const reply = await archive()
    await release.promise
    return reply
  })
  lifecycle.follow()
  const loading = lifecycle.loadArchive()
  expect(await store.setState(projectId, b, 'pause')).toMatchObject({ value: { state: 'paused' } })
  api.emit('workContexts.lifecycleChanged', { id: b, at: 1 })
  await vi.advanceTimersByTimeAsync(0)
  release.resolve()
  await loading
  expect(lifecycle.archiveLoaded).toBe(true)
  expect(lifecycle.archived).toMatchObject([{ id: a, state: 'archived' }])
})

it('die schnelle Archivantwort zu A unterschlägt keine neue Fassung von B aus derselben Liste', async () => {
  const { a, b, contexts, lifecycle, api, store, projectId, provenance } = await setup()
  const release = deferred<void>()
  api.answer(workContexts.list, async () => {
    const reply = await store.list(projectId)
    await release.promise
    return reply
  })
  api.answer(workContexts.archive, async () => {
    const reply = await store.list(projectId, undefined, true)
    await release.promise
    return reply
  })
  contexts.follow()
  lifecycle.follow()
  const data = { base: 1, title: 'Neues B', operationId: crypto.randomUUID(), changes: [], provenance }
  expect(await store.update(projectId, b, data)).toMatchObject({ value: { revision: 2 } })
  api.emit('workContexts.changed', { id: b, revision: 2 })
  expect(await store.setState(projectId, a, 'archive')).toMatchObject({ value: { state: 'archived' } })
  api.emit('workContexts.lifecycleChanged', { id: a, at: 1 })
  await vi.advanceTimersByTimeAsync(0)
  expect(contexts.current?.state).toBe('archived')
  release.resolve()
  await vi.advanceTimersByTimeAsync(0)
  expect(contexts.contexts).toMatchObject([{ id: b, revision: 2, title: 'Neues B' }])
})
