// Ticket 04: Der App-Rahmen zeigt Herkunft, Statuswort und Antwortvorschau, sendet nur auf Aktion
// des Nutzers und nur einmal je Aktion, und behält eine gespeicherte Antwort mit ihrem Statuswort.
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InteractionFrame from '@src/renderer/src/components/interactions/InteractionFrame.vue'
import { useInteractionsStore } from '@src/renderer/src/stores/interactions'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '../../../../../fakes/session-id'

const base: FrameItem = {
  interactionId: 'i1',
  version: 1,
  title: 'Navigation vergleichen',
  sessionId: sid('s1'),
  state: 'pending',
  question: {
    id: 'layout',
    options: [
      { id: 'side', label: 'Seitenleiste' },
      { id: 'top', label: 'Kopfleiste' }
    ]
  }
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
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ x: 10, y: 20, width: 600, height: 400 }) as DOMRect
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function mountFrame(item: FrameItem = base) {
  const api = createFakeApi()
  api.answer(interactions.open, () => ({ tabId: 'g1' }))
  return mountWithApp(InteractionFrame, { props: { item }, attach: true, api })
}

describe('App-Rahmen einer Custom-Seite', () => {
  it('zeigt Titel, Herkunft, Fassung und das Statuswort, öffnet den Gast und meldet seine Fläche', async () => {
    const { wrapper, api } = mountFrame()
    await flushPromises()
    expect(wrapper.get('h2').text()).toBe('Navigation vergleichen')
    expect(wrapper.text()).toContain('Unbekannte Session')
    expect(wrapper.text()).toContain('Fassung 1')
    expect(wrapper.get('[data-test="status-word"]').text()).toBe('Offen')
    expect(wrapper.get('[data-test="status-word"]').attributes('role')).toBe('status')
    expect(api.interactions.open).toHaveBeenCalledWith({ interactionId: 'i1' })
    expect(api.interactions.reportBounds).toHaveBeenLastCalledWith(
      expect.objectContaining({ interactionId: 'i1', rect: { x: 10, y: 20, width: 600, height: 400 } })
    )
    wrapper.unmount()
    expect(api.interactions.close).toHaveBeenCalledWith({ interactionId: 'i1' })
  })

  it('lässt Senden ohne lokale Auswahl aus und zeigt die Auswahl als Vorschau', async () => {
    const { wrapper } = mountFrame()
    await flushPromises()
    expect(wrapper.get('[data-test="send"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-test="draft"]').text()).toBe('Keine Auswahl')
    await wrapper.setProps({ item: { ...base, draft: 'top' } })
    expect(wrapper.get('[data-test="draft"]').text()).toBe('Kopfleiste')
    expect(wrapper.get('[data-test="send"]').attributes('disabled')).toBeUndefined()
  })

  it('sendet bei einem Doppelklick einmal, mit einer eventId je Aktion', async () => {
    const { wrapper, api } = mountFrame({ ...base, draft: 'top' })
    let finish: (() => void) | undefined
    api.answer(
      interactions.send,
      (input) =>
        new Promise((done) => {
          finish = () => done({ ...base, sent: { kind: 'answer', optionId: 'top', delivery: 'stored' } })
          expect(input).toMatchObject({ action: 'send', version: 1 })
        })
    )
    await flushPromises()
    await wrapper.get('[data-test="send"]').trigger('click')
    await wrapper.get('[data-test="send"]').trigger('click')
    expect(api.interactions.send).toHaveBeenCalledTimes(1)
    finish?.()
    await flushPromises()
  })

  it('wiederholt einen gescheiterten Versand mit derselben eventId', async () => {
    const { wrapper, api } = mountFrame({ ...base, draft: 'top' })
    api.answer(interactions.send, () => ({ reason: 'unavailable' }))
    await flushPromises()
    await wrapper.get('[data-test="send"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe('Nicht gesendet')
    await wrapper.get('[data-test="send"]').trigger('click')
    await flushPromises()
    const ids = api.interactions.send.mock.calls.map(([input]) => input.eventId)
    expect(ids).toHaveLength(2)
    expect(ids[0]).toBe(ids[1])
  })

  it('schickt Ablehnen und eigene Antwort als eigene Aktionen', async () => {
    const { wrapper, api } = mountFrame()
    api.answer(interactions.send, () => ({ reason: 'conflict' }))
    await flushPromises()
    const buttons = () => wrapper.findAll('button')
    await buttons()
      .find((button) => button.text() === 'Ablehnen')!
      .trigger('click')
    await flushPromises()
    await buttons()
      .find((button) => button.text() === 'Eigene Antwort')!
      .trigger('click')
    await wrapper.get('textarea').setValue('Beides behalten')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.interactions.send.mock.calls.map(([input]) => [input.action, input.text])).toEqual([
      ['decline', undefined],
      ['own', 'Beides behalten']
    ])
  })

  it('zeigt eine gespeicherte Antwort mit „Gespeichert“, bis sie zugestellt ist', async () => {
    const stored: FrameItem = {
      ...base,
      state: 'answered',
      sent: { kind: 'answer', optionId: 'side', delivery: 'stored' }
    }
    const { wrapper } = mountFrame(stored)
    await flushPromises()
    expect(wrapper.get('[data-test="status-word"]').text()).toBe('Gespeichert')
    expect(wrapper.get('[data-test="sent-answer"]').text()).toBe('Seitenleiste · Gespeichert')
    expect(wrapper.find('[data-test="send"]').exists()).toBe(false)
    await wrapper.setProps({ item: { ...stored, sent: { ...stored.sent!, delivery: 'delivered' } } })
    expect(wrapper.get('[data-test="status-word"]').text()).toBe('Zugestellt')
  })

  it('zeigt nach einer eigenen Antwort bei offener Frage die Auswahl, die Senden schicken würde', async () => {
    const { wrapper } = mountFrame({
      ...base,
      draft: 'top',
      sent: { kind: 'custom_answer', text: 'Beides', delivery: 'stored' }
    })
    await flushPromises()
    expect(wrapper.get('[data-test="draft"]').text()).toBe('Kopfleiste')
    expect(wrapper.find('[data-test="sent-answer"]').exists()).toBe(false)
  })

  it('folgt den Fragen der Umgebung über interactions.changed', async () => {
    const { api } = mountFrame()
    const store = useInteractionsStore()
    api.answer(interactions.items, () => [base])
    const stop = store.follow()
    await flushPromises()
    expect(store.items).toEqual([base])
    expect(store.open).toBe(1)
    stop()
  })
})
