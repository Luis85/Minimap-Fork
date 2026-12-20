import { createPinia, setActivePinia } from 'pinia'
import { effectScope, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePageContextStore } from '@src/renderer/src/stores/page-context'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { session } from '../../../builders'

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

describe('Ansicht des Fensters an den Hauptprozess (agenten-zugriff/05)', () => {
  it('meldet die Ansicht sofort beim Folgen, Änderungen höchstens alle 250 ms, mit dem Schalter', async () => {
    const scope = effectScope()
    const store = usePageContextStore()
    scope.run(() => store.follow())
    expect(api.view.changed).toHaveBeenLastCalledWith({ subject: { kind: 'grid', counts: {} }, included: true })

    useSessionsStore().sessions = [session({ status: 'running' })]
    store.included = false
    await nextTick()
    expect(api.view.changed).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(250)
    expect(api.view.changed).toHaveBeenLastCalledWith({
      subject: { kind: 'grid', counts: { running: 1 } },
      included: false
    })
    scope.stop()
  })

  it('meldet beim Fokus des Fensters erneut und nach dem Ende des Folgens nichts mehr', async () => {
    const scope = effectScope()
    const store = usePageContextStore()
    scope.run(() => store.follow())
    vi.advanceTimersByTime(300)
    window.dispatchEvent(new Event('focus'))
    expect(api.view.changed).toHaveBeenCalledTimes(2)
    scope.stop()
    store.included = false
    await nextTick()
    vi.advanceTimersByTime(300)
    window.dispatchEvent(new Event('focus'))
    expect(api.view.changed).toHaveBeenCalledTimes(2)
  })
})
