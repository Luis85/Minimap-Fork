/** Entwürfe im nativen Chat, wenn ein anderes Fenster gespeichert hat und das Nachlesen ausbleibt. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { deferred } from '@tests/support/deferred'
import { initial, link, mounts, open, sessionId } from './native-chat-context-world'

const unsaved = 'Entwurf nicht lokal gespeichert. Prüfe Änderungen in einem anderen Fenster.'

afterEach(() => {
  vi.useRealTimers()
})

async function waitingForDraft(items: SavedDraft['items'] = []) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const pending = deferred<void>()
  onTestFinished(() => pending.resolve())
  const original: SavedDraft = { text: 'A', revision: 'original', quote: '', references: [], items: [] }
  const state = { ...initial, draft: original }
  const { wrapper, start, api } = await open([link], false, state)
  const field = wrapper.get('textarea')
  expect(field.element.value).toBe('A')

  let stored: SavedDraft = { ...original, revision: 'extern', text: 'C', items }
  api.answer(contract.native.saveDraft, ({ previous, draft }) => {
    if (previous !== stored.revision) return { reason: 'busy' }
    stored = draft
    return { value: true }
  })
  const { snapshot, saveDraft } = api.native
  snapshot.mockImplementation(async () => {
    await pending.promise
    return { value: { ...initial, draft: stored } }
  })

  await field.setValue('B')
  await vi.advanceTimersByTimeAsync(180)
  expect(saveDraft).toHaveBeenCalledExactlyOnceWith({
    sessionId,
    previous: 'original',
    draft: expect.objectContaining({ text: 'B', items: [] })
  })
  expect(snapshot.mock.calls).toEqual([[sessionId], [sessionId]])
  expect(wrapper.get<HTMLButtonElement>('.send').element.disabled).toBe(true)

  async function expire() {
    await vi.advanceTimersByTimeAsync(10_000)
    pending.resolve()
    await flushPromises()
    expect(wrapper.get('.queue [role="status"]').text()).toBe(unsaved)
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
  }
  return { wrapper, field, start, saveDraft, snapshot, expire, pending, stored: () => stored }
}

it('übernimmt nach erneutem Lesen auch den ungesendeten Folgeauftrag und lässt ihn pausiert', async () => {
  const options = { model: 'm', effort: null, profile: 'read-only' } as const
  const item = { id: 'later', text: 'Danach prüfen', options, quote: '', references: [] }
  const { wrapper, field, expire, saveDraft, snapshot, start, stored } = await waitingForDraft([item])
  await expire()
  await wrapper.get('.retry-draft').trigger('click')
  await flushPromises()
  expect(snapshot).toHaveBeenCalledTimes(3)
  const choice = wrapper.get('.queue .stored')
  expect(choice.text()).toBe('Gespeicherten Entwurf')
  await choice.trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(field.element.value).toBe('C')
  expect(stored()).toMatchObject({ text: 'C', items: [item] })
  expect(stored().items).toEqual([item])
  expect(wrapper.findAll('section.queue li p').map((row) => row.text())).toEqual(['Danach prüfen'])
  expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
  expect(saveDraft).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
})

it('sichert den ursprünglichen Text nach einem Konflikt erst nach ausdrücklicher Wahl über die fremde Fassung', async () => {
  const { wrapper, field, expire, saveDraft, start, stored } = await waitingForDraft()
  await expire()
  await field.setValue('A')
  await vi.advanceTimersByTimeAsync(180)
  const retry = wrapper.find('.retry-draft')
  // Der automatische Versuch kann den Konflikt schon wieder angezeigt haben.
  expect(wrapper.get('.queue [role="status"], .queue [role="alert"]').text()).toBe(
    retry.exists() ? unsaved : 'Es gibt zwei Entwürfe. Welchen möchtest du behalten?'
  )
  if (retry.exists()) await retry.trigger('click')
  await flushPromises()
  expect(saveDraft).toHaveBeenCalledTimes(2)
  expect(saveDraft).toHaveBeenLastCalledWith({
    sessionId,
    previous: 'original',
    draft: expect.objectContaining({ text: 'A' })
  })
  expect(stored().text).toBe('C')
  expect(field.element.value).toBe('A')
  await wrapper.get('.queue .local').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(saveDraft).toHaveBeenCalledTimes(3)
  expect(saveDraft).toHaveBeenLastCalledWith({
    sessionId,
    previous: 'extern',
    draft: expect.objectContaining({ text: 'A' })
  })
  expect(stored().text).toBe('A')
  expect(stored().revision).not.toBe('extern')
  expect(wrapper.find('.retry-draft').exists()).toBe(false)
  expect(start).not.toHaveBeenCalled()
})

it('gibt die während des Nachlesens geänderte Eingabe nach einer Frist zum Senden frei', async () => {
  const { wrapper, field, saveDraft, snapshot, start } = await waitingForDraft()
  await field.setValue('Neue Eingabe')
  await vi.advanceTimersByTimeAsync(9_999)
  const send = wrapper.get<HTMLButtonElement>('.send')
  expect(send.element.disabled).toBe(true)
  await vi.advanceTimersByTimeAsync(1)
  expect(send.element.disabled).toBe(false)
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.get('.queue [role="status"]').text()).toBe(unsaved)
  expect(field.element.value).toBe('Neue Eingabe')
  expect(saveDraft).toHaveBeenCalledTimes(1)
  expect(snapshot).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
  send.element.click()
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ sessionId, prompt: 'Neue Eingabe' }))
})

it('wiederholt beim Schließen während des Nachlesens den abgewiesenen Schreibversuch nicht', async () => {
  const { wrapper, pending, saveDraft, snapshot, start } = await waitingForDraft()
  const mounted = mounts.pop()
  expect(mounted).toBe(wrapper)
  wrapper.unmount()
  pending.resolve()
  await flushPromises()
  await vi.advanceTimersByTimeAsync(10_180)
  expect(saveDraft).toHaveBeenCalledTimes(1)
  expect(snapshot).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
})
