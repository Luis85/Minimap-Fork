/** Änderungen an der Warteschlange während einer offenen Start- oder Speicheranfrage. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { editQueued, expectFreshItem, heldStart, paused, props, started, task } from './native-chat-late-start-world'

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

async function awaitingEditConfirmation() {
  const { wrapper, api, server, start } = await heldStart({ items: [task('A', 'x')] })
  const { saveDraft } = api.native
  const save = saveDraft.getMockImplementation()!
  const pending = deferred<void>()
  onTestFinished(() => pending.resolve())
  saveDraft.mockImplementationOnce(async (input) => {
    const result = await save(input)
    await pending.promise
    return result
  })
  await editQueued(wrapper, 'B')
  await vi.advanceTimersByTimeAsync(180)
  expect(saveDraft).toHaveBeenCalledOnce()
  expect(server.saved.items).toEqual([task('B', expect.any(String))])
  return { wrapper, server, start, pending, savedId: server.saved.items[0]!.id }
}

it('sperrt den Start bis zur Speicherbestätigung und sendet B mit der gesicherten Kennung', async () => {
  const { wrapper, start, pending, savedId } = await awaitingEditConfirmation()
  const next = wrapper.get<HTMLButtonElement>('.queue .next')
  expect.soft(next.element.disabled).toBe(true)
  await next.trigger('click')
  await flushPromises()
  expect(start).not.toHaveBeenCalled()

  pending.resolve()
  await flushPromises()
  expect(start).not.toHaveBeenCalled()
  expect(savedId).not.toBe('x')
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: savedId, prompt: 'B' }))
})

it('sichert eine weitere Änderung während der ersten Sicherung unter einer eigenen stabilen Kennung', async () => {
  const { wrapper, server, start, pending, savedId } = await awaitingEditConfirmation()
  await editQueued(wrapper, 'C')
  pending.resolve()
  await vi.advanceTimersByTimeAsync(180)
  expectFreshItem(server.saved, 'C', savedId)
  const id = server.saved.items[0]!.id
  expect(id).not.toBe('x')

  await wrapper.get('form textarea').setValue('Weitere Eingabe')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: 'Weitere Eingabe', items: [task('C', id)] })
  paused(wrapper, ['C'])
  expect(start).not.toHaveBeenCalled()
})

it('behält die Kennung von A bei einer Rückänderung vor dem ersten Speichern', async () => {
  const original = task('A', 'x')
  const { wrapper, server, start } = await heldStart({ items: [original] })
  await editQueued(wrapper, 'B')
  await editQueued(wrapper, 'A')
  await wrapper.get('form textarea').setValue('Neue Eingabe')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: 'Neue Eingabe', items: [original] })
  expect(start).not.toHaveBeenCalled()
})
