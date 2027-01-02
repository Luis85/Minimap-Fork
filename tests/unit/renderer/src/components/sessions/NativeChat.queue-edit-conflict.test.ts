/** Zwei Fenster bearbeiten denselben Folgeauftrag und sichern gegen dieselbe Ausgangsfassung. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { editQueued, expectFreshItem, heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

async function competingEdit(local: 'B' | 'C', withStart = true) {
  const { wrapper, api, reply, server, start } = await heldStart({ items: [task('A', 'x')] })
  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  if (withStart) {
    await wrapper.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'A' }))
    server.state = started('x', 'A')
    reply.resolve({ reason: 'storage' })
    await flushPromises()
  }

  await editQueued(other, 'B')
  await other.get('form textarea').setValue('Zweiter Entwurf')
  await vi.advanceTimersByTimeAsync(180)
  const stored = structuredClone(server.saved)
  expect(stored.revision).not.toBe('r1')
  expect(stored.text).toBe('Zweiter Entwurf')
  expect(stored.items).toEqual([task('B', expect.any(String))])

  await editQueued(wrapper, local)
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  await field.setValue('Erster Entwurf')
  await vi.advanceTimersByTimeAsync(180)
  const { saveDraft } = api.native
  expect(saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous: 'r1' }))
  await expect(saveDraft.mock.results.at(-1)!.value).resolves.toEqual({ reason: 'busy' })
  expect(server.saved).toEqual(stored)

  async function choose(choice: 'local' | 'stored') {
    await wrapper.get(`.queue .${choice}`).trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    expect(field.element.value).toBe(choice === 'local' ? 'Erster Entwurf' : 'Zweiter Entwurf')
    expect(server.saved.text).toBe(field.element.value)
    paused(wrapper, ['B'])
    if (withStart) expectFreshItem(server.saved, 'B', 'x')
    else expect(server.saved.items).toEqual(stored.items)
    expect(start).toHaveBeenCalledTimes(withStart ? 1 : 0)
  }
  return { wrapper, choose }
}

it.each(['local', 'stored'] as const)(
  'bewahrt nach dem Start von A das in beiden Fenstern bearbeitete B genau einmal (Wahl %s)',
  async (choice) => {
    const { choose } = await competingEdit('B')
    await choose(choice)
  }
)

it('zeigt nach dem Start von A beide Änderungen und erlaubt die Wahl erst nach Angleichung', async () => {
  const { wrapper, choose } = await competingEdit('C')
  const warning = wrapper.get('.queue.controls [role="alert"]').text()
  expect(warning).toContain('„B“')
  expect(warning).toContain('„C“')
  expect(wrapper.get<HTMLButtonElement>('.queue .stored').element.disabled).toBe(true)
  expect(wrapper.get<HTMLButtonElement>('.queue .local').element.disabled).toBe(true)
  await editQueued(wrapper, 'B')
  expect(wrapper.get<HTMLButtonElement>('.queue .stored').element.disabled).toBe(false)
  await choose('local')
})

it('übernimmt ohne Start das gemeinsame B einmal und lässt die eigene Eingabe wählen', async () => {
  const { choose } = await competingEdit('B', false)
  await choose('local')
})

async function savedInOtherWindow() {
  const { wrapper, pinia, api, server, start, reply } = await heldStart({ items: [task('A', 'x')] })
  wrapper.unmount()
  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await editQueued(other, 'B')
  await vi.advanceTimersByTimeAsync(180)
  expectFreshItem(server.saved, 'B', 'x')
  return { other, pinia, api, server, start, reply }
}

async function confirmBAndReopen(chat: Awaited<ReturnType<typeof savedInOtherWindow>>, id: string) {
  const { other, pinia, api, server, start, reply } = chat
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: id, prompt: 'B' }))
  const accepted = started(id, 'B')
  server.state = accepted
  reply.resolve({ value: accepted })
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([])
  other.unmount()

  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  expect(reopened.get('.user').text()).toContain('B')
  expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('')
  expect.soft(reopened.findAll('section.queue li')).toHaveLength(0)
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  expect(server.saved.items).toEqual([])
  expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
}

it('holt beim Wiederöffnen A nicht zurück, nachdem das zweite Fenster B gesichert und gestartet hat', async () => {
  const chat = await savedInOtherWindow()
  const id = chat.server.saved.items[0]!.id
  await chat.other.get('.queue .next').trigger('click')
  await flushPromises()
  await confirmBAndReopen(chat, id)
})

it('holt das aus X entstandene A nach dem Sofortstart von B im zweiten Fenster nicht zurück', async () => {
  const { wrapper, pinia, api, server, start, reply } = await heldStart({ items: [task('X', 'x')] })
  await editQueued(wrapper, 'A')
  await vi.advanceTimersByTimeAsync(180)
  expectFreshItem(server.saved, 'A', 'x')
  const savedId = server.saved.items[0]!.id
  wrapper.unmount()

  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await editQueued(other, 'B')
  await other.get('.queue .next').trigger('click')
  await flushPromises()
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  expect(start).toHaveBeenCalledOnce()
  const { commandId } = start.mock.calls[0]![0]
  expect(commandId).not.toBe(savedId)
  expect(commandId).not.toBe('x')
  await confirmBAndReopen({ other, pinia, api, server, start, reply }, commandId)
})

async function savedBackToA() {
  const { other, pinia, api, server, start } = await savedInOtherWindow()
  const idOfB = server.saved.items[0]!.id
  await editQueued(other, 'A')
  await vi.advanceTimersByTimeAsync(180)
  expectFreshItem(server.saved, 'A', 'x')
  expect(server.saved.items[0]!.id).not.toBe(idOfB)
  const confirmed = structuredClone(server.saved)
  other.unmount()
  await flushPromises()
  return { pinia, api, server, start, confirmed }
}

it('übernimmt beim Wiederöffnen im selben Fenster die zurückgeänderte Fassung nur einmal', async () => {
  const { pinia, api, server, start, confirmed } = await savedBackToA()
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  paused(reopened, ['A'])
  expect(server.saved).toEqual(confirmed)
  expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
  await reopened.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ commandId: confirmed.items[0]!.id, prompt: 'A' })
  )
})

it('behält das zurückgeänderte A mit neuer Kennung, obwohl das frühere A im Verlauf steht', async () => {
  const { pinia, api, server, start, confirmed } = await savedBackToA()
  server.state = started('x', 'A')
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  expect(reopened.get('.user').text()).toContain('A')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toEqual(confirmed)
  paused(reopened, ['A'])
  await reopened.get('form textarea').setValue('Weitere Eingabe')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: 'Weitere Eingabe', items: confirmed.items })
  paused(reopened, ['A'])
  expect(start).not.toHaveBeenCalled()
})

it('überträgt beim Wiederöffnen den Fehlversuch von A nicht auf das anderswo gesicherte B', async () => {
  const { wrapper, pinia, api, server, reply, start } = await heldStart({ items: [task('A', 'x')] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  reply.resolve({ reason: 'storage' })
  await flushPromises()
  expect(wrapper.find('.queue [role="alert"]').exists()).toBe(true)
  wrapper.unmount()

  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await editQueued(other, 'B')
  await vi.advanceTimersByTimeAsync(180)
  expectFreshItem(server.saved, 'B', 'x')
  const id = server.saved.items[0]!.id
  other.unmount()
  const accepted = started('x', 'A')
  server.state = accepted

  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  paused(reopened, ['B'])
  expect.soft(reopened.find('.queue [role="alert"]').exists()).toBe(false)
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await flushPromises()
  expect(start).toHaveBeenCalledOnce()
  await reopened.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenLastCalledWith(expect.objectContaining({ commandId: id, prompt: 'B' }))
})
