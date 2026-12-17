import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { contract } from '@src/shared/contract'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'

const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const projectId = '0c1a5f2e-62d6-4f7b-9a26-0e0f7a6f5e11'
const context = { id, projectId, title: 'Stand', revision: 1, created: 1, updated: 1, content: 'a' }
const { content: _content, ...summary } = context

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
})

describe('Arbeitsstände des Fensters (M15, Ticket 49)', () => {
  it('lädt die Liste und meldet eine nötige Wiederverknüpfung als Grund', async () => {
    api.answer(contract.workContexts.list, () => ({ value: [summary] }))
    const store = useWorkContextsStore()
    expect(await store.load()).toEqual([summary])
    expect(store.problem).toBeNull()
    api.answer(contract.workContexts.list, () => ({ reason: 'relink', cause: 'moved' }))
    expect(await store.load()).toBeUndefined()
    expect(store.problem).toEqual({ reason: 'relink', cause: 'moved' })
    expect(store.contexts).toEqual([summary])
  })
  it('legt an, öffnet und speichert gegen die geöffnete Revision', async () => {
    api.answer(contract.workContexts.create, (draft) => ({ value: { ...context, ...draft } }))
    api.answer(contract.workContexts.read, () => ({ value: context }))
    api.answer(contract.workContexts.update, ({ base, content, title }) => ({
      value: { ...context, revision: base + 1, content, title: title ?? context.title }
    }))
    const store = useWorkContextsStore()
    expect(await store.save('nichts offen')).toBeUndefined()
    await store.create('Stand', 'a')
    expect(store.contexts).toEqual([summary])
    await store.open(id)
    expect(await store.save('b', 'Neu')).toMatchObject({ revision: 2, content: 'b', title: 'Neu' })
    expect(store.contexts).toEqual([{ ...summary, revision: 2, title: 'Neu' }])
    expect(api.workContexts.update).toHaveBeenCalledWith({ id, base: 1, content: 'b', title: 'Neu' })
    api.answer(contract.workContexts.update, () => ({ reason: 'stale' }))
    expect(await store.save('c')).toBeUndefined()
    expect(store.problem).toEqual({ reason: 'stale' })
    expect(store.current).toMatchObject({ revision: 2, content: 'b' })
  })
})
