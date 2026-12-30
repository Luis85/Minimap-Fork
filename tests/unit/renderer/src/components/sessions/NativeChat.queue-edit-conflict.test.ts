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
