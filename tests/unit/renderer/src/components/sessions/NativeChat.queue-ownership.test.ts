/** Ein neues Fenster übernimmt den Chat, bevor das bisherige die Antwort auf den Start erhält. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial } from './native-chat-context-world'
import { heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

it('sichert beim Besitzwechsel den offenen Auftrag A mit der Eingabe C bis zur späten Ablehnung', async () => {
  const items = [task('A', 'x')]
  const { wrapper, api, server, start, reply } = await heldStart({ items })
  await wrapper.get('section.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'A' }))
  server.state = { ...initial, history: [{ commandId: 'x', prompt: 'A', events: [] }] }
  wrapper.unmount()
  await flushPromises()

  const successor = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await successor.get('form textarea').setValue('C')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.text).toBe('C')
  expect.soft(server.saved.items).toEqual(items)
  const next = successor.find('section.queue .next')
  if (next.exists()) await next.trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledOnce()

  server.state = initial
  reply.resolve({ reason: 'permission-required', refusedCommandId: 'x' })
  await flushPromises()
  successor.unmount()
  await flushPromises()
  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('C')
  paused(reopened, ['A'])
  expect(server.saved).toMatchObject({ text: 'C', items })
  expect(start).toHaveBeenCalledOnce()
})

async function reopenDuringStart(text: string, provisional = false) {
  const { wrapper, pinia, api, server, start, reply } = await heldStart({ items: [task('A', 'x')] })
  await wrapper.get('section.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'A' }))
  wrapper.unmount()
  await flushPromises()

  // Ein älterer Entwurf enthält unter derselben Kennung gegebenenfalls eine Bearbeitung.
  const items = [task(text, 'x')]
  server.saved = { ...server.saved, revision: 'r2', items }
  if (provisional) server.state = { ...initial, history: [{ commandId: 'x', prompt: 'A', events: [] }] }
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  return { reopened, pinia, api, server, start, reply, items }
}

it.each([true, false])(
  'bewahrt B beim Wiederöffnen im selben Fenster vor der späten Bestätigung für A (vorläufige Zeile %s)',
  async (provisional) => {
    const { reopened, server, start, reply, items } = await reopenDuringStart('B', provisional)
    expect.soft(reopened.findAll('.queue-recovery .wording').map((row) => row.text())).toEqual(['B'])
    const accepted = started('x', 'A')
    server.state = accepted
    reply.resolve({ value: accepted })
    await flushPromises()
    await vi.advanceTimersByTimeAsync(180)
    expect.soft(server.saved.items).toEqual(items)
    expect.soft(reopened.findAll('.queue-recovery .wording').map((row) => row.text())).toEqual(['B'])
    expect(reopened.findAll('section.queue li')).toHaveLength(0)
    await reopened.get('form textarea').setValue('C')
    await vi.advanceTimersByTimeAsync(180)
    expect(server.saved).toMatchObject({ text: 'C', items })
    expect(start).toHaveBeenCalledOnce()
  }
)

function expectOnlyB(wrapper: VueWrapper) {
  const offers = wrapper.findAll('.queue-recovery .wording')
  expect.soft(offers.map((row) => row.text())).toEqual(['B'])
  expect.soft(offers.map((row) => row.isVisible())).toEqual([true])
  expect.soft(wrapper.findAll('section.queue li')).toHaveLength(0)
}

it('bewahrt B beim zweiten Wiederöffnen und Sichern von C vor der Antwort auf A', async () => {
  const { reopened, pinia, api, server, start, items } = await reopenDuringStart('B')
  expectOnlyB(reopened)
  reopened.unmount()
  await flushPromises()
  expect(server.saved).toMatchObject({ revision: 'r2', items })

  const again = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  expectOnlyB(again)
  await again.get('form textarea').setValue('C')
  await vi.advanceTimersByTimeAsync(180)
  expectOnlyB(again)
  expect(server.saved).toMatchObject({ text: 'C', items })
  expect(start).toHaveBeenCalledOnce()
})

it.each([
  { choice: 'local', text: 'C' },
  { choice: 'stored', text: 'Extern' }
])('bewahrt B nach Ablehnung von A bei der Wahl der Eingabe „$text“', async ({ choice, text }) => {
  const { reopened, api, server, start, reply, items } = await reopenDuringStart('B')
  expectOnlyB(reopened)
  server.state = initial
  reply.resolve({ reason: 'permission-required', refusedCommandId: 'x' })
  await flushPromises()
  expectOnlyB(reopened)

  server.saved = { ...server.saved, revision: 'r3', text: 'Extern' }
  const field = reopened.get<HTMLTextAreaElement>('form textarea')
  await field.setValue('C')
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous: 'r2' }))
  expect(server.saved).toMatchObject({ revision: 'r3', text: 'Extern', items })
  await reopened.get(`.queue .${choice}`).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.find('.queue .stored').exists()).toBe(false)
  expect(field.element.value).toBe(text)
  expectOnlyB(reopened)
  expect(server.saved).toMatchObject({ text, items })
  expect(start).toHaveBeenCalledOnce()
})

it('bietet den unveränderten Auftrag A beim Wiederöffnen und nach Bestätigung nicht erneut an', async () => {
  const { reopened, server, start, reply } = await reopenDuringStart('A')
  expect(reopened.find('.queue-recovery').exists()).toBe(false)
  const accepted = started('x', 'A')
  server.state = accepted
  reply.resolve({ value: accepted })
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.find('.queue-recovery').exists()).toBe(false)
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  expect(server.saved.items).toEqual([])
  expect(start).toHaveBeenCalledOnce()
})
