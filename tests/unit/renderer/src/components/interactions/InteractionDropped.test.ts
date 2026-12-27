// Ticket 83: Meldet eine eigene Seite einen Wert unter einem nicht erlaubten Feldnamen, nennt der Fuß des Rahmens den
// Namen als Status und als Text; Namen einer fremden Seite werden nie zu HTML. Daten unter `prototype` und
// `constructor` stehen in der Vorschau der Folgeaktion und gehen so an den Hauptprozess.
import { flushPromises } from '@vue/test-utils'
import * as v from 'valibot'
import { afterEach, describe, expect, it } from 'vitest'
import InteractionFrame from '@src/renderer/src/components/interactions/InteractionFrame.vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { sid } from '@tests/fakes/session-id'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const base: FrameItem = {
  interactionId: 'i1',
  version: 1,
  sessionId: sid('s1'),
  state: 'pending',
  shownHere: true,
  question: {
    id: 'wahl',
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' }
    ]
  }
}

async function mountFrame(part: Partial<FrameItem>) {
  const api = createFakeApi()
  api.answer(interactions.open, () => ({ tabId: 'g1' }))
  api.answer(interactions.confirmRequest, () => base)
  // Wie aus dem echten Hauptprozess: durch das Schema des Vertrags.
  const item = v.parse(interactions.items.output, [{ ...base, ...part }])[0]!
  const { wrapper } = mountWithApp(InteractionFrame, { props: { item }, attach: true, api })
  await flushPromises()
  return { wrapper, api }
}

const notice = '[data-test="dropped-fields"]'

afterEach(() => setLanguage('de'))

describe('Meldung zu nicht erlaubten Feldnamen im Rahmen (83)', () => {
  it('fehlt, solange alles ankam', async () => {
    const { wrapper } = await mountFrame({})
    expect(wrapper.find(notice).exists()).toBe(false)
  })

  it('nennt jeden Namen als Status, auf Deutsch und Englisch', async () => {
    const { wrapper } = await mountFrame({ dropped: { names: ['__proto__', '_x'], more: true } })
    expect(wrapper.get(notice).attributes('role')).toBe('status')
    expect(wrapper.get(notice).text()).toBe(
      'Nicht übernommen, weil der Feldname nicht erlaubt ist: „__proto__“, „_x“ und weitere'
    )
    setLanguage('en')
    await flushPromises()
    expect(wrapper.get(notice).text()).toBe(
      'Not kept because the field name is not allowed: “__proto__”, “_x” and more'
    )
  })

  it('zeigt einen Namen mit HTML als Text', async () => {
    const { wrapper } = await mountFrame({ dropped: { names: ['<img src=x>'] } })
    expect(wrapper.get(notice).find('img').exists()).toBe(false)
    expect(wrapper.get(notice).text()).toContain('„<img src=x>“')
  })

  it('zeigt und bestätigt die Daten einer Folgeaktion unter prototype und constructor', async () => {
    const data = { name: 'n', prototype: 'p', constructor: 'c' }
    const { wrapper, api } = await mountFrame({ proposal: { action: 'weiter', data } })
    expect(wrapper.get('[data-test="request"]').text()).toBe('weiter · name: n · prototype: p · constructor: c')
    await wrapper.get('[data-test="confirm"]').trigger('click')
    await flushPromises()
    const sent: unknown = api.interactions.confirmRequest.mock.lastCall?.[0]
    expect(v.parse(interactions.confirmRequest.input, sent).data).toEqual(data)
  })
})
