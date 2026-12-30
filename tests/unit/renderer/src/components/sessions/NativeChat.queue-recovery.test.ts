/** Ältere Entwürfe können unter der Kennung eines versandten Auftrags noch einen anderen Wortlaut enthalten. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { entryPath } from '@src/shared/brands'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial } from './native-chat-context-world'
import { heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

function expectOffer(wrapper: VueWrapper, text: string) {
  expect(wrapper.findAll('.queue-recovery')).toHaveLength(1)
  const offer = wrapper.get('.queue-recovery')
  const wording = offer.get('.wording')
  expect(wording.isVisible()).toBe(true)
  expect(wording.text()).toBe(text)
  const keep = offer.get('button.keep')
  const discard = offer.get('button.discard')
  expect(keep.isVisible()).toBe(true)
  expect(discard.isVisible()).toBe(true)
  expect(keep.text()).toBe('Übernehmen')
  expect(discard.text()).toBe('Verwerfen')
  const hint = offer.text().replace(text, '').replace(keep.text(), '').replace(discard.text(), '')
  expect(hint.trim()).not.toBe('')
}

it('bewahrt B neben der neuen Eingabe und bietet es nach erneutem Öffnen weiterhin getrennt an', async () => {
  const accepted = started('x', 'A')
  const { wrapper, api, server, start } = await heldStart({ items: [task('B', 'x')] }, accepted)
  expect(wrapper.get('.user').text()).toContain('A')
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expectOffer(wrapper, 'B')
  await wrapper.get('form textarea').setValue('Weitere Eingabe')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: 'Weitere Eingabe', items: [task('B', 'x')] })
  wrapper.unmount()
  await flushPromises()

  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Weitere Eingabe')
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expectOffer(reopened, 'B')
  expect(start).not.toHaveBeenCalled()
})

it('übernimmt B pausiert und sendet Bezüge und Zitat erst auf Klick mit der neu gesicherten Kennung', async () => {
  const row = {
    ...task('B', 'x'),
    quote: 'Aus der Antwort',
    references: [{ kind: 'lines' as const, entry: entryPath('a.ts'), from: 2, to: 5 }]
  }
  const accepted = started('x', 'A')
  const { wrapper, api, server, start } = await heldStart({ items: [row] }, accepted)
  await wrapper.get('.queue-recovery .keep').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  paused(wrapper, ['B'])
  expect(server.saved.items).toEqual([{ ...row, id: expect.any(String) }])
  const commandId = server.saved.items[0]!.id
  expect(commandId).not.toBe('x')

  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).not.toHaveBeenCalled()
  paused(wrapper, ['B'])
  await wrapper.get('section.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      commandId,
      prompt: 'B',
      options: row.options,
      references: [...row.references, { kind: 'quote', text: row.quote }]
    })
  )
})

it('verwirft nur B und erhält die Eingabe und die übrige Warteschlange', async () => {
  const first = task('Vorher')
  const last = task('Danach')
  const items = [first, task('B', 'x'), last]
  const { wrapper, server, start } = await heldStart({ text: 'Eingabe', items }, started('x', 'A'))
  paused(wrapper, ['Vorher', 'Danach'])
  await wrapper.get('.queue-recovery .discard').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  expect(server.saved).toMatchObject({ text: 'Eingabe', items: [first, last] })
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Eingabe')
  paused(wrapper, ['Vorher', 'Danach'])
  expect(start).not.toHaveBeenCalled()
})

it('bietet den gesendeten Wortlaut nicht erneut an und lässt denselben Text mit anderer Kennung stehen', async () => {
  const other = task('A', 'y')
  const { wrapper, start, server } = await heldStart({ items: [task('A', 'x'), other] }, started('x', 'A'))
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  paused(wrapper, ['A'])
  await wrapper.get('form textarea').setValue('Neue Eingabe')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([other])
  expect(start).not.toHaveBeenCalled()
})

it('lässt B bei ungeklärtem Ausgang von A bis zur Wahl außerhalb der Warteschlange', async () => {
  const state = { ...initial, history: [{ commandId: 'x', prompt: 'A', events: [] }] }
  const text = 'B mit einem längeren Wortlaut, dessen Ende sichtbar bleiben muss.'
  const { wrapper, start } = await heldStart({ items: [task(text, 'x')] }, state)
  expectOffer(wrapper, text)
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expect(start).not.toHaveBeenCalled()
})

it('hält bei 49 weiteren Aufträgen den letzten Speicherplatz für die offene Wahl frei', async () => {
  const others = Array.from({ length: 49 }, (_, index) => task(String(index)))
  const row = task('B', 'x')
  const { wrapper, server, start } = await heldStart({ items: [...others, row] }, started('x', 'A'))
  await wrapper.get('form textarea').setValue('Weiterer Auftrag')
  const add = wrapper.find('.enqueue')
  if (add.exists()) await add.trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.text).toBe('Weiterer Auftrag')
  expect(server.saved.items).toHaveLength(50)
  expect(server.saved.items).toEqual(expect.arrayContaining([...others, row]))
  paused(
    wrapper,
    others.map((item) => item.text)
  )
  expectOffer(wrapper, 'B')
  expect(start).not.toHaveBeenCalled()
})
