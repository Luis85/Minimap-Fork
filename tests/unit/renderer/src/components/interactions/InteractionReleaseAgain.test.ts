// workflow-board/94: An einer beantworteten Frage steht „Noch einmal freigeben“ nur, solange ein Workflow-Lauf auf eine neue
// Antwort wartet; der Klick schickt die gezeigte Antwort als Bezug, bei einem Fehler wieder mit derselben eventId.
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InteractionFrame from '@src/renderer/src/components/interactions/InteractionFrame.vue'
import { openDecisions, sectionOf } from '@src/renderer/src/interactions/decision-list'
import { statusWordOf } from '@src/renderer/src/interactions/frame-words'
import { interactions } from '@src/shared/contract/interactions'
import { de } from '@src/shared/i18n/de'
import type { FrameItem } from '@src/shared/interactions/frame'
import { sid } from '@tests/fakes/session-id'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const done: FrameItem = {
  interactionId: 'i1',
  version: 1,
  title: 'Freigabe',
  sessionId: sid('s1'),
  state: 'answered',
  question: { id: 'optionId', options: [{ id: 'yes', label: 'Ja' }] },
  block: 'choice',
  sent: { kind: 'answer', optionId: 'yes', delivery: 'delivered' }
}
const waiting: FrameItem = { ...done, releaseAgain: 'e1' }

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

function mountFrame(item: FrameItem) {
  const api = createFakeApi()
  api.answer(interactions.open, () => ({ local: true as const }))
  return mountWithApp(InteractionFrame, { props: { item }, attach: true, api })
}

describe('Noch einmal freigeben', () => {
  it('fehlt, wenn kein Lauf wartet', async () => {
    const { wrapper } = mountFrame(done)
    await flushPromises()
    expect(wrapper.find('[data-test="release-again"]').exists()).toBe(false)
  })

  it('zeigt die bisherige Antwort, was der Klick bewirkt, und schickt ihren Bezug; danach ist es weg', async () => {
    const { wrapper, api } = mountFrame(waiting)
    api.answer(interactions.releaseAgain, () => ({ reason: 'unavailable' }))
    await flushPromises()
    expect(wrapper.get('[data-test="sent-answer"]').text()).toContain('Ja')
    const again = wrapper.get('[data-test="release-again"]')
    expect(again.text()).toContain(de.interactions.again.waits)
    await again.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe('Nicht gesendet')
    api.answer(interactions.releaseAgain, () => done)
    await again.get('button').trigger('click')
    await flushPromises()
    const calls = api.interactions.releaseAgain.mock.calls.map(([input]) => input)
    expect(calls).toHaveLength(2)
    expect(calls[0]).toEqual({ interactionId: 'i1', version: 1, supersedes: 'e1', eventId: expect.any(String) })
    expect(calls[1]).toEqual(calls[0])
    await wrapper.setProps({ item: done })
    expect(wrapper.find('[data-test="release-again"]').exists()).toBe(false)
  })

  it('ist gesperrt, solange ein anderes Fenster die Frage zeigt', async () => {
    const { wrapper } = mountFrame({ ...waiting, shownHere: false })
    await flushPromises()
    expect(wrapper.get('[data-test="release-again"] button').attributes('disabled')).toBeDefined()
  })

  it('die Frage steht wieder unter „Offen“, zählt mit und sagt als Wort, warum', () => {
    expect([sectionOf(done), sectionOf(waiting)]).toEqual(['done', 'open'])
    expect(openDecisions([done, waiting])).toBe(1)
    expect(statusWordOf(waiting, de.interactions)).toBe('Lauf wartet')
    expect(statusWordOf(done, de.interactions)).toBe('Zugestellt')
  })
})
