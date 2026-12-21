// native-agent-sessions/47: Aus dem Chat geöffnet führt die Großansicht in dieselbe Session zurück, an die Karte,
// die sie öffnete; sonst wie bisher zum Raster.
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import DecisionsView from '@src/renderer/src/components/interactions/DecisionsView.vue'
import { useInteractionsStore } from '@src/renderer/src/stores/interactions'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { session } from '@tests/unit/builders'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

const item: FrameItem = {
  interactionId: 'i1',
  version: 1,
  title: 'Navigation',
  sessionId: sid('s1'),
  state: 'pending',
  question: { id: 'q', options: [{ id: 'a', label: 'A' }] }
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    }
  )
  vi.stubGlobal('matchMedia', () => ({ addEventListener: () => {}, removeEventListener: () => {} }))
})
afterEach(() => vi.unstubAllGlobals())

function mountView(pinia?: Pinia, shown: FrameItem = item) {
  const api = createFakeApi()
  api.answer(interactions.items, () => [shown])
  api.answer(interactions.open, ({ interactionId }) => ({ tabId: `g-${interactionId}` }))
  const mounted = mountWithApp(DecisionsView, { api, ...(pinia && { pinia }) })
  useInteractionsStore().follow()
  return mounted
}

it('führt aus dem Chat geöffnet mit „Zur Session“ zurück und gibt der Karte den Fokus zurück', async () => {
  const { wrapper } = mountView()
  const native = session({ id: 's1', kind: 'native' })
  useSessionsStore().sessions = [native]
  const terminals = useTerminalsStore()
  // Je nach Ansicht öffnet `useOpenSession` die Session im Vollbild oder wechselt dorthin.
  const open = vi.spyOn(terminals, 'openSession').mockResolvedValue(undefined as never)
  const switched = vi.spyOn(terminals, 'switchSession').mockResolvedValue(undefined as never)
  const store = useInteractionsStore()
  store.returnTo = { sessionId: sid('s1'), interactionId: 'i1' }
  await flushPromises()
  const back = wrapper.get('header button')
  expect(back.text()).toContain('Zur Session')
  await back.trigger('click')
  await flushPromises()
  expect([...open.mock.calls, ...switched.mock.calls]).toEqual([[native]])
  expect(store.returning).toBe('i1')
  expect(store.returnTo).toBeUndefined()
  expect(wrapper.emitted('back')).toBeUndefined()
})

it('geht ohne Rücksprung wie bisher zurück zum Raster', async () => {
  const { wrapper } = mountView()
  await flushPromises()
  await wrapper.get('header button').trigger('click')
  expect(wrapper.emitted('back')).toHaveLength(1)
})

it('vergisst den Rücksprung, wenn die Seite anders verlassen wird, und einen alten beim nächsten Besuch', async () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useInteractionsStore()
  store.returning = 'alt'
  const { wrapper } = mountView(pinia)
  await flushPromises()
  expect(store.returning).toBeUndefined()
  store.returnTo = { sessionId: sid('s1'), interactionId: 'i1' }
  wrapper.unmount()
  expect(store.returnTo).toBeUndefined()
})

// Kriterium 1: Aus dem Chat geöffnet zeigt die Großansicht dieselbe Frage mit Auswahl und Markierung, und beides
// bleibt nach „Zur Session“ für die Karte erhalten.
it('behält aus dem Chat geöffnet Auswahl und Markierung der Frage, auch nach dem Rücksprung', async () => {
  const marked: FrameItem = {
    ...item,
    draft: 'a',
    annotations: [{ eventId: 'm1', version: 1, anchor: { kind: 'page' }, comment: 'Zu schmal' }]
  }
  const { wrapper } = mountView(undefined, marked)
  useSessionsStore().sessions = [session({ id: 's1', kind: 'native' })]
  vi.spyOn(useTerminalsStore(), 'openSession').mockResolvedValue(undefined as never)
  vi.spyOn(useTerminalsStore(), 'switchSession').mockResolvedValue(undefined as never)
  const store = useInteractionsStore()
  store.choose('i1')
  store.returnTo = { sessionId: sid('s1'), interactionId: 'i1' }
  await flushPromises()
  const markers = wrapper.get('[data-test="markers"]')
  expect(markers.text()).toContain('Zu schmal')
  expect(markers.text()).toContain('Version 1')
  await wrapper.get('header button').trigger('click')
  await flushPromises()
  expect(store.items).toEqual([expect.objectContaining({ draft: 'a', annotations: marked.annotations })])
})
