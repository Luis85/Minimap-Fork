// remote-control/431, 432: Der Text zu einer geänderten Frage wartet auf ein Ja; der Grund einer ausstehenden Antwort steht da.
import { nextTick } from 'vue'
import { expect, it } from 'vitest'
import InteractionAnswerNote from '@src/renderer/src/components/interactions/InteractionAnswerNote.vue'
import { useInteractionsStore } from '@src/renderer/src/stores/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

const item: FrameItem = {
  interactionId: 'i1',
  version: 1,
  title: 'Navigation',
  sessionId: sid('s1'),
  state: 'pending',
  question: { id: 'layout', options: [] }
}

it('sperrt den eigenen Text, sobald der Agent die Frage ändert, bis der Nutzer ihn behält oder neu beginnt', async () => {
  const { wrapper } = mountWithApp(InteractionAnswerNote, { props: { item } })
  const store = useInteractionsStore()
  store.items = [item]
  store.draftOwn('i1', 'Halb fertig')
  await nextTick()
  expect(wrapper.text()).toBe('')

  const newer = { ...item, version: 2 }
  store.items = [newer]
  await wrapper.setProps({ item: newer })
  expect(wrapper.text()).toContain('Die Frage wurde geändert.')
  expect(store.isOwnOutdated(newer)).toBe(true)
  await wrapper.get('button').trigger('click')
  expect(store.isOwnOutdated(newer)).toBe(false)
  expect(store.ownDrafts).toEqual({ i1: 'Halb fertig' })
  expect(wrapper.text()).toBe('')

  const third = { ...item, version: 3 }
  store.items = [third]
  expect(store.isOwnOutdated(third)).toBe(true)
  // Weiterschreiben ist kein Ja zur neuen Fassung.
  store.draftOwn('i1', 'Halb fertig, neu')
  expect(store.isOwnOutdated(third)).toBe(true)
  store.draftOwn('i1', '')
  store.draftOwn('i1', 'Von vorn')
  expect(store.isOwnOutdated(third)).toBe(false)
})

it('nennt, warum der Agent die Antwort noch nicht hat, mit dem nächsten Schritt', () => {
  const { wrapper } = mountWithApp(InteractionAnswerNote, {
    props: { item: { ...item, state: 'answered', deliveryHold: 'right' } }
  })
  expect(wrapper.get('[role=status]').text()).toContain('Erlaube am Rechner „Sessions starten“')
})
