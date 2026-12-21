import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import type { PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import PrList from '@src/renderer/src/components/pull-requests/PrList.vue'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import PrIntegration from '@src/renderer/src/components/pull-requests/PrIntegration.vue'

const calls = vi.hoisted(() => ({ change: vi.fn(), list: vi.fn() }))
vi.mock('@src/renderer/src/app/api', () => ({ api: { pullRequests: calls } }))
vi.mock('@src/renderer/src/stores/work-contexts', () => ({ useWorkContextsStore: () => ({ contexts: [] }) }))

function item(id: string): PullRequest {
  return {
    id,
    title: id,
    description: '',
    owner: null,
    stage: 'design',
    branch: id,
    base: 'main',
    worktree: null,
    contextId: null,
    github: null,
    merged: false,
    closed: false,
    blockers: [],
    tickets: [],
    favorite: id !== 'b',
    notes: [],
    approval: null,
    local: true
  }
}
async function prepare() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = usePullRequestsStore()
  const snapshot: PrSnapshot = {
    items: ['a', 'b', 'c'].map(item),
    revision: 1,
    login: null,
    syncedAt: null,
    invalid: 0
  }
  calls.list.mockResolvedValue({ value: snapshot })
  calls.change.mockReset().mockResolvedValue({ value: snapshot })
  await store.load()
  return { store, pinia }
}

describe('PR-Liste', () => {
  it('sendet bei gefiltertem Ziehen nur die geänderte Teilmenge mit der Revision', async () => {
    const { store, pinia } = await prepare()
    store.filter = 'favorites'
    const wrapper = mount(PrList, { global: { plugins: [pinia] } })
    const grips = wrapper.findAll('.grip')
    expect(grips.map((g) => g.text())).toEqual(['1', '3'])
    const transfer = new Map<string, string>()
    const dataTransfer = {
      setData: (k: string, v: string) => transfer.set(k, v),
      getData: (k: string) => transfer.get(k),
      get types() {
        return [...transfer.keys()]
      },
      setDragImage: vi.fn()
    }
    await grips[1]!.trigger('dragstart', { dataTransfer })
    const row = wrapper.get('.item')
    await row.trigger('dragover', { dataTransfer, clientY: -1 })
    await row.trigger('drop', { dataTransfer })
    expect(calls.change).toHaveBeenCalledWith({ revision: 1, action: { kind: 'rank', ids: ['c', 'a'] } })
    wrapper.unmount()
  })
  it('lässt bei einem Schreibkonflikt die Reihenfolge bestehen', async () => {
    const { store, pinia } = await prepare()
    calls.change.mockResolvedValue({ reason: 'conflict' })
    const wrapper = mount(PrList, { global: { plugins: [pinia] } })
    await wrapper.get('.grip').trigger('keydown', { altKey: true, key: 'ArrowDown' })
    await flushPromises()
    expect(store.problem).toBe('conflict')
    expect(store.items.map((p) => p.id)).toEqual(['a', 'b', 'c'])
    wrapper.unmount()
  })
  it('veröffentlicht erst nach getrennter Bestätigung mit geprüftem Repository', async () => {
    const { store, pinia } = await prepare()
    store.inspection = {
      head: 'abc',
      base: 'def',
      dirty: false,
      diff: '',
      checks: [],
      comments: [],
      commits: [],
      repository: 'example/repo'
    }
    const wrapper = mount(PrIntegration, { props: { pr: item('a') }, global: { plugins: [pinia] } })
    await wrapper.findAll('button')[1]!.trigger('click')
    expect(wrapper.text()).toContain('example/repo')
    expect(calls.change).not.toHaveBeenCalled()
    await wrapper.get('.primary').trigger('click')
    expect(calls.change).toHaveBeenCalledWith({
      revision: 1,
      action: expect.objectContaining({
        kind: 'publish',
        id: 'a',
        head: 'abc',
        base: 'def',
        repository: 'example/repo'
      })
    })
    wrapper.unmount()
  })
})
