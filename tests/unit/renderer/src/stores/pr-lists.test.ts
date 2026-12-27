/** Die Projektsperre ordnet den Abgleich und die Schreiber, aber keine unabhängige Liste. */
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { PrResult, PrSnapshot } from '@src/shared/pull-requests'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'

const state = (revision: number, login: string): PrSnapshot => ({
  items: [],
  revision,
  syncedAt: null,
  invalid: 0,
  login
})

function race() {
  setActivePinia(createPinia())
  const env = useEnvironmentStore()
  env.environment = { name: 'A', path: '/a' }
  const store = usePullRequestsStore()
  store.snapshot = state(1, 'Anfang')
  const sync = deferred<PrResult<PrSnapshot>>()
  const list = deferred<PrResult<PrSnapshot>>()
  const fresh = deferred<PrResult<PrSnapshot>>()
  const read = vi.fn(() => fresh.promise).mockImplementationOnce(() => list.promise)
  const request = vi.fn(() => sync.promise)
  const api = fakeApi()
  api.answer(pullRequests.sync, request)
  api.answer(pullRequests.list, read)
  api.answer(pullRequests.cancel, () => undefined)
  const syncing = store.sync()
  const loading = store.load()
  const switchBack = () => {
    env.environment = { name: 'B', path: '/b' }
    env.environment = { name: 'A', path: '/a' }
    store.snapshot = state(15, 'Zurück')
  }
  return { store, sync, list, fresh, request, read, syncing, loading, switchBack }
}

it.each([true, false])('prüft bei konkurrierendem Abgleich einmal die Liste (Liste zuerst: %s)', async (first) => {
  const { store, sync, list, fresh, request, read, syncing, loading } = race()
  if (first) {
    list.resolve({ value: state(95, 'Liste') })
    await loading
    sync.resolve({ value: state(8, 'Netz') })
  } else {
    sync.resolve({ value: state(8, 'Netz') })
    await syncing
    list.resolve({ value: state(95, 'Liste') })
  }
  await flushPromises()
  expect(store.snapshot?.login).toBe(first ? 'Liste' : 'Netz')
  expect(read).toHaveBeenCalledTimes(2)
  fresh.resolve({ value: state(4, 'Frisch') })
  await Promise.all([syncing, loading])
  await flushPromises()
  expect(store.snapshot?.login).toBe('Frisch')
  expect(store.loading || store.syncing).toBe(false)
  expect(read).toHaveBeenCalledTimes(2)
  expect(request).toHaveBeenCalledOnce()
})

it.each(['gleicher Stand', 'Wechsel', 'später Wechsel', 'Lesefehler'])(
  'begrenzt die Nachlese beim Abgleich: %s',
  async (step) => {
    const { store, sync, list, fresh, read, syncing, loading, switchBack } = race()
    list.resolve({ value: state(25, 'Liste') })
    await loading
    if (step === 'Wechsel') switchBack()
    sync.resolve({ value: state(step === 'gleicher Stand' ? 25 : 4, 'Netz') })
    await flushPromises()
    if (step === 'später Wechsel') switchBack()
    if (step === 'Lesefehler') fresh.resolve({ reason: 'offline' })
    else fresh.resolve({ value: state(12, 'Frisch') })
    await syncing
    await flushPromises()
    expect(read).toHaveBeenCalledTimes(step === 'Wechsel' || step === 'gleicher Stand' ? 1 : 2)
    if (step.endsWith('Wechsel')) expect(store.snapshot?.login).toBe('Zurück')
    if (step === 'Lesefehler') {
      expect(store.snapshot?.login).toBe('Liste')
      expect(store.problem).toBe('offline')
    }
  }
)
