/** Bestätigte Pausen beim Sichern der nächsten Chatnachricht (native-agent-sessions/127). */
import { afterEach, expect, it, vi } from 'vitest'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import { deferred } from '@tests/support/deferred'
import { unmountLeftovers } from '@tests/unit/mount'
import { paused } from './native-chat-late-start-world'
import {
  expectWaitingItems,
  first,
  input,
  pendingStart,
  refuseWithPause,
  second,
  warning
} from './native-chat-reference-refusal'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

it('übernimmt die bestätigte Pause im offenen Chat und sichert die nächste Eingabe auf dieser Revision', async () => {
  const chat = await pendingStart()
  const { wrapper, api, server, start } = chat
  const pause = await refuseWithPause(chat)
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(server.saved.revision).toBe(pause.revision)
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(manualStart(pause.id)).toBe(true)
  expect(wrapper.get('section.queue li [role="status"]').text()).toBe(warning)
  paused(wrapper, [first.text, second.text])

  await wrapper.get('form textarea').setValue(input)
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ previous: pause.revision }))
  expect(server.saved.text).toBe(input)
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(start).toHaveBeenCalledOnce()
})

async function pauseDuringSave() {
  const chat = await pendingStart()
  const { saveDraft } = chat.api.native
  const saving = deferred<{ reason: 'busy' }>()
  saveDraft.mockReturnValueOnce(saving.promise)
  const field = chat.wrapper.get('form textarea')
  await field.setValue(input)
  await vi.advanceTimersByTimeAsync(180)
  expect(saveDraft).toHaveBeenCalledOnce()
  expect(saveDraft.mock.calls[0]![0].draft.text).toBe(input)

  const pause = await refuseWithPause(chat)
  expect(saveDraft.mock.calls[0]![0].previous).toBe(pause.previous)
  return { chat, field, saveDraft, saving, pause }
}

it('sichert den Text auf der bestätigten Pausenrevision, wenn die laufende Sicherung danach busy meldet', async () => {
  const { chat, field, saveDraft, saving, pause } = await pauseDuringSave()
  const { wrapper, server, start } = chat
  saving.resolve({ reason: 'busy' })
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(server.saved.text).toBe(input)
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect.soft(wrapper.find('.queue .stored').exists()).toBe(false)

  const previous = server.saved.revision
  await field.setValue('Prüfe auch die Fußnoten')
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(server.saved.text).toBe('Prüfe auch die Fußnoten')
  expect(saveDraft.mock.calls.map(([call]) => call.previous)).toEqual([pause.previous, pause.revision, previous])
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(manualStart(pause.id)).toBe(true)
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(start).toHaveBeenCalledOnce()
})

it('bietet bei einer fremden Sicherung nach der bestätigten Pause die Entwurfswahl an', async () => {
  const { chat, saveDraft, saving, pause } = await pauseDuringSave()
  const { wrapper, server, start } = chat
  const foreign = { ...server.saved, revision: 'r3', text: 'Entwurf B' }
  server.saved = structuredClone(foreign)
  saving.resolve({ reason: 'busy' })
  await vi.advanceTimersByTimeAsync(180)

  expect.soft(saveDraft.mock.calls.map(([call]) => call.previous)).toEqual([pause.previous, pause.revision])
  expect(wrapper.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
  expect(server.saved).toEqual(foreign)
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(manualStart(pause.id)).toBe(true)
  expect(start).toHaveBeenCalledOnce()
})
