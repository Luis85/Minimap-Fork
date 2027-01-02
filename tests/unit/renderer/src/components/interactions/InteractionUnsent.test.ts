// remote-control/431: Antwortet ein anderes Gerät zuerst, bleibt der eigene angefangene Text lesbar und kopierbar.
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import InteractionUnsent from '@src/renderer/src/components/interactions/InteractionUnsent.vue'
import { useInteractionsStore } from '@src/renderer/src/stores/interactions'
import { clipboard } from '@src/shared/contract/clipboard'
import type { FrameItem } from '@src/shared/interactions/frame'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

const pending: FrameItem = {
  interactionId: 'i1',
  version: 1,
  title: 'Navigation',
  sessionId: sid('s1'),
  state: 'pending',
  question: { id: 'layout', options: [] }
}

function mountUnsent() {
  const written: string[] = []
  const api = createFakeApi()
  api.answer(clipboard.writeText, ((text: string) => (written.push(text), { ok: true })) as never)
  const { wrapper } = mountWithApp(InteractionUnsent, { props: { item: pending }, api })
  return { wrapper, written, store: useInteractionsStore() }
}

describe('der eigene Text nach der Antwort eines anderen Geräts', () => {
  it('steht erst da, wenn die Frage zu ist, lässt sich kopieren und geht mit „Schließen“', async () => {
    const { wrapper, written, store } = mountUnsent()
    store.draftOwn('i1', 'Halb fertig')
    await flushPromises()
    expect(wrapper.find('[data-test=unsent]').exists()).toBe(false)
    await wrapper.setProps({ item: { ...pending, state: 'answered' } })
    const shown = wrapper.get('[data-test=unsent]').text()
    expect(shown).toContain('Halb fertig')
    expect(shown).toContain('Nicht gesendet, die Frage ist schon beantwortet')
    await wrapper.findAll('button')[0]!.trigger('click')
    await flushPromises()
    expect(written).toEqual(['Halb fertig'])
    expect(wrapper.findAll('button')[0]!.text()).toBe('Kopiert')
    await wrapper.findAll('button')[1]!.trigger('click')
    expect(wrapper.find('[data-test=unsent]').exists()).toBe(false)
    expect(store.ownDrafts).toEqual({})
  })

  it('fehlt ohne angefangenen Text', async () => {
    const { wrapper, store } = mountUnsent()
    store.draftOwn('i1', '  ')
    await wrapper.setProps({ item: { ...pending, state: 'declined' } })
    expect(wrapper.find('[data-test=unsent]').exists()).toBe(false)
  })
})
