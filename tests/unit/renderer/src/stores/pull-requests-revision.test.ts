/** Eine bereits sichtbare Ablehnung gehört nur zu dem Stand, den das Formular gesendet hat. */
import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import PullRequestsPage from '@src/renderer/src/components/pull-requests/PullRequestsPage.vue'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { pullRequestMessages } from '@src/shared/i18n/pull-requests'
import type { PrResult, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const words = pullRequestMessages.de.pullRequests
const file = '.minimap/pull-requests/pr-csv.md'
const record: PullRequest = {
  ...{ id: 'pr-csv', title: 'CSV', description: 'Export', stage: 'design', branch: 'csv', base: 'main' },
  ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ blockers: [], tickets: [], favorite: false, approval: null, local: true, notes: [] }
}
const state: PrSnapshot = { items: [record], revision: 1, syncedAt: null, invalid: 0, login: 'Kim' }

async function publish() {
  const change = Promise.withResolvers<PrResult<PrSnapshot>>()
  const api = createFakeApi()
  api.answer(pullRequests.list, () => ({ value: state }))
  api.answer(pullRequests.claim, () => ({ value: null }))
  api.answer(pullRequests.cancel, () => undefined)
  api.answer(pullRequests.inspect, () => ({
    value: {
      head: 'abc',
      base: 'def',
      diff: '',
      dirty: false,
      checks: [],
      commits: [],
      comments: [],
      checksPassed: true,
      login: 'Kim',
      repository: 'org/demo',
      workflows: []
    }
  }))
  api.answer(pullRequests.change, () => change.promise)
  const { wrapper } = mountWithApp(PullRequestsPage, { api, language: 'de', attach: true })
  await flushPromises()
  const store = usePullRequestsStore()
  store.open(record.id)
  await flushPromises()
  await wrapper
    .findAll('button')
    .find((button) => button.text() === words.publish)!
    .trigger('click')
  await flushPromises()
  await wrapper.get('.pr-panel .primary').trigger('click')
  await flushPromises()
  expect(store.saving).toBe(true)
  return { api, wrapper, store, change }
}

it.each([
  ['load', 'Formular', 2],
  ['sync', 'Formular', 2],
  ['load', 'Kopf', 2],
  ['sync', 'Kopf', 2],
  ['load', 'Formular', 1],
  ['sync', 'Kopf', 1]
] as const)('prüft den Stand der Meldung nach spätem %s im %s mit Revision %i', async (refresh, place, revision) => {
  const { api, wrapper, store, change } = await publish()
  const list = Promise.withResolvers<PrResult<PrSnapshot>>()
  api.answer(pullRequests.list, () => list.promise)
  api.answer(pullRequests.sync, () => list.promise)
  const read = store[refresh]()
  await flushPromises()
  change.resolve({ reason: 'damaged', damage: { kind: 'not-kept', file, field: '1.10' } })
  await flushPromises()
  const detail = `${words.errors.damaged} · ${words.damage.reasons['not-kept']} (1.10): ${file}`
  expect(wrapper.get('.pr-panel [role=alert]').text()).toBe(detail)
  if (place === 'Kopf') {
    store.tab = 'changes'
    await flushPromises()
    expect(store.changeDamage?.file).toBe(file)
  }
  const title = revision === 1 ? record.title : 'Neuer Stand'
  list.resolve({ value: { ...state, revision, items: [{ ...record, title }] } })
  await read
  await flushPromises()
  expect(store.selected?.title).toBe(title)
  expect(store.saving || store.loading || store.syncing).toBe(false)
  const alerts = wrapper.findAll('[role=alert]').map((alert) => alert.text())
  expect(alerts).toEqual([revision === 1 ? detail : words.errors.stale])
})
