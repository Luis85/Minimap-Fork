/** Die Browser-Vorschau und der lokale Clickdummy haben keinen Updater im Hauptprozess. */
import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { expect, it, onTestFinished, vi } from 'vitest'
import { logWrites } from '@clickdummy/write-log'
import { createApi } from '@src/shared/contract/client'
import { useUpdatesStore } from '@src/renderer/src/stores/updates'
import { createFakeTransport } from '@tests/support/fake-transport'
import { fakeApi } from '@tests/unit/api-module'
import { createSampleTransport } from '@tests/web/sample-data'

it.each(['start', 'environment'] as const)(
  'liefert in der Browser-Vorschau einen ausgeschalteten Updater (%s)',
  async (view) => {
    const api = createApi(createSampleTransport(view).transport)
    expect(await api.updates.state()).toEqual({ status: 'off' })
    expect(await api.updates.check()).toEqual({ status: 'off' })
  }
)

it('liefert den Stand auch über die Clickdummy-Brücke ohne Schreibzugriff', async () => {
  const record = vi.fn()
  const sample = createSampleTransport('environment', 'en', { id: 'win32' })
  const api = createApi(logWrites(sample.transport, record))
  expect(await api.updates.state()).toEqual({ status: 'off' })
  expect(record).not.toHaveBeenCalled()
})

it('bleibt auch ohne Antwort einer Vorschau beim Start und beim Nachlesen bedienbar', async () => {
  setActivePinia(createPinia())
  const api = fakeApi()
  // Ein Transport ohne Antwort für den Kanal liefert undefined.
  const empty = createApi(createFakeTransport().transport)
  api.updates.state.mockImplementation(empty.updates.state)
  const store = useUpdatesStore()
  const scope = effectScope()
  onTestFinished(() => scope.stop())
  scope.run(() => store.follow())
  await flushPromises()
  expect(store.state).toEqual({ status: 'off' })
  expect(store.visible).toBe(false)
  api.emit('updates.changed', {
    status: 'ready',
    release: { version: '1.0.0', date: '', notes: '', mode: 'download', url: '' }
  })
  expect(store.visible).toBe(true)
  await store.refresh()
  expect(store.state).toEqual({ status: 'off' })
  expect(store.visible).toBe(false)
  expect(await store.restart()).toBe('unavailable')
  expect(api.updates.restart).not.toHaveBeenCalled()
})
