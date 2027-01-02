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

async function reopenAfterStart(queued: 'A' | 'B', refusal?: 'busy') {
  const { wrapper, api, reply, server, start } = await heldStart({ items: [task('A', 'x')] })
  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'A' }))

  if (queued === 'B') await editQueued(other, 'B')
  else await other.get('form textarea').setValue('Zweiter Entwurf')
  if (refusal) {
    start.mockResolvedValueOnce({ reason: refusal })
    await other.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenNthCalledWith(2, expect.objectContaining({ prompt: queued }))
    expect(api.native.saveDraft).not.toHaveBeenCalled()
  }
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.revision).not.toBe('r1')
  const expected = task(queued, queued === 'A' ? 'x' : expect.any(String))
  expect(server.saved.items).toEqual([expected])
  const savedId = server.saved.items[0]!.id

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
  return { reopened, api, start, server, savedId, snapshot: accepted.snapshot }
}

it('zeigt Auftrag B aus dem zweiten Fenster pausiert und startet ihn erst auf Klick mit neuer Kennung', async () => {
  const { reopened, api, start, snapshot, savedId } = await reopenAfterStart('B')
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
  expect(next.commandId).toBe(savedId)
})

it('behält B nach abgewiesenem Sofortstart im zweiten Fenster neben dem Verlauf von A', async () => {
  const { reopened, server, start } = await reopenAfterStart('B', 'busy')
  paused(reopened, ['B'])
  await reopened.get('form textarea').setValue('C')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.text).toBe('C')
  expectFreshItem(server.saved, 'B', 'x')
  expect(start).toHaveBeenCalledTimes(2)
})

it('bietet nach dem Sofortstart von B beim Öffnen mit dem alten Entwurf weder A noch B erneut an', async () => {
  const original = task('A', 'x')
  const { wrapper, api, start, reply, server } = await heldStart({ items: [original] })
  await editQueued(wrapper, 'B')
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ prompt: 'B' }))
  const accepted = started(start.mock.calls[0]![0].commandId, 'B')
  server.state = accepted
  reply.resolve({ value: accepted })
  await flushPromises()
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(server.saved.items).toEqual([original])

  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  expect(reopened.get('.user').text()).toContain('B')
  expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('')
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  expect(start).toHaveBeenCalledOnce()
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

function holdSaveReply({ saveDraft }: Awaited<ReturnType<typeof heldStart>>['api']['native']) {
  const save = saveDraft.getMockImplementation()!
  const pending = deferred<void>()
  onTestFinished(() => pending.resolve())
  saveDraft.mockImplementationOnce(async (input) => {
    const result = await save(input)
    await pending.promise
    return result
  })
  return pending
}

it('verwendet für B auch während der Erstsicherung von A eine eigene Kennung', async () => {
  const first = started('vorher', 'Vorher')
  const { wrapper, api, server, start } = await heldStart({}, first)
  const pending = holdSaveReply(api.native)
  await wrapper.get('form textarea').setValue('A')
  await wrapper.get('.enqueue').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([task('A', expect.any(String))])
  const savedId = server.saved.items[0]!.id

  await editQueued(wrapper, 'B')
  const { sessionId, runId } = first.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await flushPromises()
  expect(start).not.toHaveBeenCalled()
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).not.toHaveBeenCalledWith(expect.objectContaining({ commandId: savedId }))

  pending.resolve()
  await vi.advanceTimersByTimeAsync(180)
  expectFreshItem(server.saved, 'B', savedId)
  // War der Start bis zur Bestätigung gesperrt, ist jetzt ein neuer Klick nötig.
  if (!start.mock.calls.length) {
    await wrapper.get('.queue .next').trigger('click')
    await flushPromises()
  }
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ commandId: server.saved.items[0]!.id, prompt: 'B' })
  )
})

async function awaitingEditConfirmation() {
  const { wrapper, pinia, api, server, start } = await heldStart({ items: [task('A', 'x')] })
  const pending = holdSaveReply(api.native)
  await editQueued(wrapper, 'B')
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  expect(server.saved.items).toEqual([task('B', expect.any(String))])
  return { wrapper, pinia, api, server, start, pending, savedId: server.saved.items[0]!.id }
}

it('gibt B nach der Speicherbestätigung auch im inzwischen wieder geöffneten Chat zum Start frei', async () => {
  const { wrapper, pinia, api, start, pending, savedId } = await awaitingEditConfirmation()
  wrapper.unmount()
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  pending.resolve()
  await flushPromises()
  paused(reopened, ['B'])
  expect(start).not.toHaveBeenCalled()
  expect(savedId).not.toBe('x')
  await reopened.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: savedId, prompt: 'B' }))
})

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

it('lässt C im offenen Editor stehen und übernehmen, wenn die Sicherung von B bestätigt wird', async () => {
  const { wrapper, pending, server, savedId, start } = await awaitingEditConfirmation()
  await wrapper.get('section.queue .edit').trigger('click')
  await wrapper.get('section.queue textarea').setValue('C')
  pending.resolve()
  await flushPromises()
  expect(wrapper.get<HTMLTextAreaElement>('section.queue textarea').element.value).toBe('C')
  await wrapper.get('section.queue .apply').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  paused(wrapper, ['C'])
  expectFreshItem(server.saved, 'C', savedId)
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
