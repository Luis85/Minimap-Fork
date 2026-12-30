/** Ein neues Fenster übernimmt den Chat, bevor das bisherige die Antwort auf den Start erhält. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial } from './native-chat-context-world'
import { heldStart, paused, props, task } from './native-chat-late-start-world'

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
