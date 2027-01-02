/** B bleibt geöffnet, während in einem anderen Fenster die zugehörige Quelle A gelöscht wird (122). */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it } from 'vitest'
import { contract } from '@src/shared/contract'
import type { DerivationView } from '@src/shared/work-contexts/derivations'
import type { SourcePreview, SourcesView } from '@src/shared/work-contexts/sources'
import { useWorkContextDeletionStore } from '@src/renderer/src/stores/work-context-deletion'
import { useWorkContextDerivationsStore } from '@src/renderer/src/stores/work-context-derivations'
import { useWorkContextSourcesStore } from '@src/renderer/src/stores/work-context-sources'
import { deferred } from '@tests/support/deferred'
import { fakeApi, useFakeApi } from '../../../api-module'
import { createFakeApi } from '../../../fake-api'

const source = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const open = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f12'
const projectId = '0c1a5f2e-62d6-4f7b-9a26-0e0f7a6f5e11'
const origin = { contextId: source, title: 'A', project: 'Projekt' }
const shown: SourcePreview = {
  ...origin,
  revision: 1,
  sections: [{ section: 'goal', kind: 'goal', entries: ['Ziel'] }]
}
const candidate = {
  id: open,
  title: 'B',
  project: 'Projekt',
  projectId,
  foreign: false,
  state: 'active' as const,
  revision: 1,
  milestones: []
}
const before: SourcesView = {
  sources: [
    {
      ...origin,
      session: 's1',
      projectId,
      foreign: false,
      state: 'active',
      current: 1,
      mode: 'dynamic',
      grant: 'none',
      created: 1,
      updated: 1
    }
  ],
  uses: [],
  candidates: [candidate]
}
const after: SourcesView = { sources: [], uses: [], candidates: [candidate] }

beforeEach(() => {
  const previous = fakeApi()
  useFakeApi(createFakeApi())
  setActivePinia(createPinia())
  return () => {
    useFakeApi(previous)
  }
})

it('alte Vorschau und alte Liste bringen den Inhalt der gelöschten Quelle nicht zurück', async () => {
  const api = fakeApi()
  api.answer(contract.workContextSources.list, () => ({ value: before }))
  const sources = useWorkContextSourcesStore()
  sources.follow()
  await sources.choose('s1')
  expect(sources.view.sources[0]?.title).toBe('A')

  const hold = deferred<void>()
  api.answer(contract.workContextSources.preview, () => hold.promise.then(() => ({ value: shown })))
  api.answer(contract.workContextSources.list, () => hold.promise.then(() => ({ value: before })))
  const pending = Promise.all([sources.openPreview(source), sources.load()])
  api.answer(contract.workContextSources.list, () => ({ value: after }))
  api.emit('workContextDeletion.deleted', { id: source, at: 2 })
  expect(sources.view).toEqual(after)
  await sources.load()
  hold.resolve()
  await pending
  expect(sources.view).toEqual(after)
  expect(sources.preview).toBeUndefined()
  expect(await sources.confirm(['goal'])).toBe(false)
  expect(api.workContextSources.prepare).not.toHaveBeenCalled()
})

it('eine andere Löschung schließt die angefragte Vorschau nicht', async () => {
  const api = fakeApi()
  const hold = deferred<void>()
  api.answer(contract.workContextSources.preview, () => hold.promise.then(() => ({ value: shown })))
  api.answer(contract.workContextSources.list, () => ({ value: before }))
  const sources = useWorkContextSourcesStore()
  sources.follow()
  await sources.choose('s1')
  const pending = sources.openPreview(source)
  api.emit('workContextDeletion.deleted', { id: open, at: 2 })
  hold.resolve()
  await pending
  expect(sources.preview).toEqual(shown)
})

it.each([source, open])('ein gelöschter Stand oder seine Quelle entwertet die alte Ableitung (%s)', async (id) => {
  const api = fakeApi()
  const digest = '0123456789abcdef'
  const doc: DerivationView = {
    id: crypto.randomUUID(),
    contextId: open,
    kind: 'overview',
    text: 'Aus A',
    digest,
    created: 1,
    status: { state: 'current', stale: false },
    origin: {
      sources: [{ contextId: source, revision: 1, sections: ['goal'], digest }],
      creator: { kind: 'minimap' },
      recipient: { kind: 'user' },
      purpose: 'read',
      at: 1
    }
  }
  const docs = useWorkContextDerivationsStore()
  docs.follow()
  useWorkContextDeletionStore().follow()
  api.answer(contract.workContextDerivations.list, () => ({ value: [doc] }))
  await docs.load(open)
  expect(docs.items[0]?.text).toBe('Aus A')
  const hold = deferred<void>()
  api.answer(contract.workContextDerivations.list, () => hold.promise.then(() => ({ value: [doc] })))
  const pending = docs.load(open)
  api.answer(contract.workContextDerivations.list, () => ({ value: [] }))
  api.emit('workContextDeletion.deleted', { id, at: 2 })
  expect(docs.items).toEqual([])
  hold.resolve()
  await pending
  expect(docs.items).toEqual([])
})
