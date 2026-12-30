/** Zwei Fenster teilen den Chatentwurf, während nur eines auf die Startantwort wartet. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { editQueued, heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

async function reopenAfterStart(queued: 'A' | 'B') {
  const { wrapper, api, reply, server, start } = await heldStart({ items: [task('A', 'x')] })
  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'A' }))

  if (queued === 'B') await editQueued(other, 'B')
  else await other.get('form textarea').setValue('Zweiter Entwurf')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.revision).not.toBe('r1')
  const expected = task(queued, queued === 'A' ? 'x' : expect.any(String))
  expect(server.saved.items).toEqual([expected])

  const accepted = started('x', 'A')
  server.state = accepted
  reply.resolve({ reason: 'storage' })
  await flushPromises()
  wrapper.unmount()
  other.unmount()
  await flushPromises()
  expect(server.saved.items).toEqual([expected])

  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  return { reopened, api, start, server, snapshot: accepted.snapshot }
}

it('zeigt Auftrag B aus dem zweiten Fenster pausiert und startet ihn erst auf Klick mit neuer Kennung', async () => {
  const { reopened, api, start, snapshot } = await reopenAfterStart('B')
  paused(reopened, ['B'])
  const { sessionId, runId } = snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()

  await reopened.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  const next = start.mock.calls[1]![0]
  expect(next).toMatchObject({ prompt: 'B', options: { profile: 'read-only' } })
  expect(next.commandId).not.toBe('x')
})

it('bewahrt B aus dem zweiten Fenster beim Speichern der nächsten Eingabe genau einmal', async () => {
  const { reopened, server, start } = await reopenAfterStart('B')
  await reopened.get('form textarea').setValue('C')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.text).toBe('C')
  expect(server.saved.items).toEqual([task('B', expect.any(String))])
  expect(start).toHaveBeenCalledOnce()
})

it('stellt den gesendeten Auftrag A nicht wieder her, wenn das zweite Fenster nur die Eingabe ändert', async () => {
  const { reopened, server, start } = await reopenAfterStart('A')
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  await reopened.get('form textarea').setValue('C')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: 'C', items: [] })
  expect(start).toHaveBeenCalledOnce()
})
