/** Eine Fortsetzung nach einem Ordnerwechsel gehört selbst bei gleicher Kennung nicht zur neuen Ansicht. */
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h } from 'vue'
import { expect, it, vi } from 'vitest'
import PrProblem from '@src/renderer/src/components/pull-requests/PrProblem.vue'
import { usePrChange } from '@src/renderer/src/composables/use-pr-change'
import { usePrWorkspace } from '@src/renderer/src/composables/use-pr-workspace'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { PrAction, PrResult, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'

const pr: PullRequest = {
  ...{ id: 'csv', title: 'CSV', description: 'Export', stage: 'design', branch: 'csv', base: 'main' },
  ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ blockers: [], tickets: [], notes: [], favorite: false, approval: null, local: true }
}
const state: PrSnapshot = { items: [pr], revision: 1, syncedAt: null, invalid: 0, login: null }
const edit: PrAction = { kind: 'edit', id: pr.id, title: 'PDF', description: '', tickets: [] }

async function page() {
  const api = fakeApi()
  const pinia = createPinia()
  setActivePinia(pinia)
  const folders = useEnvironmentStore()
  folders.environment = { name: 'A', path: '/a' }
  const store = usePullRequestsStore()
  store.open(pr.id)
  const inspect = vi.fn(() => ({ reason: 'offline' as const }))
  api.answer(pullRequests.inspect, inspect)
  api.answer(pullRequests.list, () => ({ value: state }))
  let workspace!: ReturnType<typeof usePrWorkspace>
  let writer!: ReturnType<typeof usePrChange>
  const view = mount(
    {
      setup() {
        workspace = usePrWorkspace()
        writer = usePrChange()
        return () => h('div', [h('button', 'A'), h(PrProblem, { reason: writer.problem.value })])
      }
    },
    { global: { plugins: [pinia] }, attachTo: document.body }
  )
  await flushPromises()
  const back = async () => {
    folders.environment = { name: 'B', path: '/b' }
    folders.environment = { name: 'A', path: '/a' }
    store.snapshot = state
    store.open(pr.id)
    await flushPromises()
  }
  return { api, store, inspect, workspace, writer, view, back }
}

it.each(['refresh', 'created'] as const)('verwirft nach Ordnerwechsel die alte Folgeaktion von %s', async (op) => {
  const { api, workspace, store, inspect, back, view } = await page()
  const list = deferred<PrResult<PrSnapshot>>()
  api.answer(pullRequests.list, () => list.promise)
  const pending = op === 'refresh' ? workspace.refresh() : workspace.created('neu')
  await back()
  inspect.mockClear()
  list.resolve({ value: state })
  await pending
  await flushPromises()
  expect(store.id).toBe(pr.id)
  expect(inspect).not.toHaveBeenCalled()
  view.unmount()
})

it('liest in derselben Ansicht die Details neu und öffnet die angelegte Akte', async () => {
  const { workspace, inspect, store, view } = await page()
  inspect.mockClear()
  await workspace.refresh()
  expect(inspect).toHaveBeenCalledOnce()
  await workspace.created('neu')
  expect(store.id).toBe('neu')
  view.unmount()
})

it('nimmt nach Ordnerwechsel der neuen Meldung nicht den Fokus', async () => {
  const { api, writer, back, view, store } = await page()
  const first = deferred<PrResult<PrSnapshot>>()
  api.answer(pullRequests.change, () => first.promise)
  const button = view.get('button').element
  const saving = writer.change(edit, button)
  await back()
  api.answer(pullRequests.change, () => ({ reason: 'blocked' }))
  await writer.change(edit, null)
  expect(writer.problem.value).toBe('blocked')
  const focus = vi.spyOn(button, 'focus')
  const scroll = vi.spyOn(view.get('[role=alert]').element, 'scrollIntoView')
  first.resolve({ reason: 'stale' })
  expect(await saving).toBe(false)
  expect(focus).not.toHaveBeenCalled()
  expect(scroll).not.toHaveBeenCalled()
  expect(writer.problem.value).toBe('blocked')
  expect(store.problem).toBeUndefined()
  view.unmount()
})

it.each([edit, { kind: 'dependencies', id: pr.id, request: { op: 'blockers', refs: ['#1'] } } satisfies PrAction])(
  'bestätigt nach Ordnerwechsel dem ursprünglichen Formular den Erfolg von $kind',
  async (action) => {
    const { api, writer, back, view } = await page()
    const first = deferred<PrResult<PrSnapshot>>()
    api.answer(pullRequests.change, () => first.promise)
    const saving = writer.change(action)
    await back()
    first.resolve({ value: state })
    expect(await saving).toBe(true)
    view.unmount()
  }
)

it.each(['Zurück', 'erneut anlegen', 'offen bleiben'])(
  'beachtet während des Nachladens nach der Anlage die Wahl „%s“',
  async (choice) => {
    const { api, workspace, store, inspect, view } = await page()
    store.showList()
    store.creating = true
    const list = deferred<PrResult<PrSnapshot>>()
    api.answer(pullRequests.list, () => list.promise)
    inspect.mockClear()
    const pending = workspace.created('neu')
    if (choice !== 'offen bleiben') store.showList()
    if (choice === 'erneut anlegen') store.creating = true
    list.resolve({ value: { ...state, items: [{ ...pr, id: 'neu' }] } })
    await pending
    await flushPromises()
    expect(store.id).toBe(choice === 'offen bleiben' ? 'neu' : undefined)
    expect(store.creating).toBe(choice === 'erneut anlegen')
    expect(inspect).toHaveBeenCalledTimes(choice === 'offen bleiben' ? 1 : 0)
    view.unmount()
  }
)
