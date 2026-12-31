/** Sichern und Bearbeiten von bestätigten Pausen im Chat (native-agent-sessions/127). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, assert, expect, it, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { native } from '@src/shared/contract/native'
import { workContexts } from '@src/shared/contract/work-contexts'
import { editedId, manualStart } from '@src/shared/sessions/native-queue-ids'
import { applyNativeEvent } from '@src/shared/sessions/native-session'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { link } from './native-chat-context-world'
import { editQueued, heldStart, paused, props, started } from './native-chat-late-start-world'
import {
  expectWaitingItems,
  files,
  first,
  input,
  type PendingChat,
  pendingStart,
  refuseWithPause,
  replyQuote,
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

async function savedManualRowWithoutBase() {
  const chat = await pendingStart()
  const { api, server, wrapper } = chat
  const pause = await refuseWithPause(chat)
  expect(manualStart(expectWaitingItems(chat).id)).toBe(true)
  expect(wrapper.get('section.queue li [role="status"]').text()).toBe(warning)

  api.answer(workContexts.detachSession, () => {
    api.workContexts.sessions.mockResolvedValue({
      value: { links: [{ ...link, role: 'none', attached: undefined }], uses: [] }
    })
    return { value: true }
  })
  await wrapper.get('.native-work-context .attachment .remove').trigger('click')
  await flushPromises()
  expect(api.workContexts.detachSession).toHaveBeenCalledExactlyOnceWith({ session: props.sessionId })
  expect(wrapper.find('.native-work-context .attachment').exists()).toBe(false)
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(server.saved.revision).toBe(pause.revision)
  return { ...chat, pause }
}

async function editAndSendImmediately({ api, wrapper }: PendingChat, text: string) {
  const writes = api.native.saveDraft.mock.calls.length
  await editQueued(wrapper, text)
  expect(wrapper.get('section.queue li p').text()).toBe(text)
  expect(api.native.saveDraft).toHaveBeenCalledTimes(writes)
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
}

const reworded = 'Prüfe nur die Fußnoten'

it('sendet die bearbeitete manuelle Zeile erst nach Bestätigung ihrer neuen Kennung', async () => {
  const chat = await savedManualRowWithoutBase()
  const { api, pause, server, start } = chat
  const { saveDraft } = api.native
  const save = saveDraft.getMockImplementation()!
  const saving = deferred<void>()
  onTestFinished(() => saving.resolve())
  saveDraft.mockImplementationOnce(async (request) => {
    await saving.promise
    return save(request)
  })
  const references = [...files, replyQuote]
  api.answer(native.start, ({ commandId, prompt }) => ({ value: started(commandId, prompt, references) }))

  await editAndSendImmediately(chat, reworded)
  expect.soft(start).toHaveBeenCalledOnce()
  expect(saveDraft).toHaveBeenCalledOnce()
  const [{ previous, draft }] = saveDraft.mock.calls[0]!
  const newId = draft.items[0]!.id
  expect(previous).toBe(pause.revision)
  expect(newId).not.toBe(pause.id)
  expect(manualStart(newId)).toBe(true)
  expect(draft.items).toEqual([{ ...first, id: newId, text: reworded }, second])
  expect(server.saved.items).toEqual([{ ...first, id: pause.id }, second])

  saving.resolve()
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenLastCalledWith({
    sessionId: props.sessionId,
    commandId: newId,
    prompt: reworded,
    options: first.options,
    references
  })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
})

it('erhält bei fremder Bearbeitung den lokalen Wortlaut der manuellen Zeile ohne Versand', async () => {
  const chat = await savedManualRowWithoutBase()
  const { api, pause, server, start, wrapper } = chat
  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await editQueued(other, 'Prüfe nur die Überschriften')
  await vi.advanceTimersByTimeAsync(180)
  const foreign = structuredClone(server.saved)
  expect(foreign.revision).not.toBe(pause.revision)
  expect(foreign.items[0]?.text).toBe('Prüfe nur die Überschriften')

  await editAndSendImmediately(chat, reworded)
  expect.soft(start).toHaveBeenCalledOnce()
  const { saveDraft } = api.native
  expect(saveDraft).toHaveBeenCalledTimes(2)
  expect(saveDraft.mock.calls.map(([call]) => call.previous)).toEqual([pause.revision, pause.revision])
  await expect(saveDraft.mock.results[1]!.value).resolves.toEqual({ reason: 'busy' })
  expect(wrapper.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
  paused(wrapper, [reworded, second.text])
  expect(server.saved).toEqual(foreign)
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
})

it('erhält bei einem Schreibfehler den lokalen Wortlaut der manuellen Zeile ohne Versand', async () => {
  const chat = await savedManualRowWithoutBase()
  const { api, pause, server, start, wrapper } = chat
  api.answer(native.saveDraft, () => ({ reason: 'storage' }))

  await editAndSendImmediately(chat, reworded)
  expect.soft(start).toHaveBeenCalledOnce()
  expect(api.native.saveDraft).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ previous: pause.revision }))
  expect(wrapper.find('.queue .retry-draft').exists()).toBe(true)
  paused(wrapper, [reworded, second.text])
  expect(server.saved.revision).toBe(pause.revision)
  expect(server.saved.items).toEqual([{ ...first, id: pause.id }, second])
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
})

async function windowWithPausedRow() {
  const row = { ...first, id: editedId(first.id, true) }
  const chat = await heldStart({ items: [row, second] })
  const { wrapper, start } = chat
  paused(wrapper, [row.text, second.text])
  const recover = wrapper.get<HTMLButtonElement>('section.queue li:first-child .recover')
  expect(recover.text()).toBe('In den Entwurf übernehmen')
  expect(recover.element.disabled).toBe(false)
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  expect(field.element.value).toBe('')
  expect(start).not.toHaveBeenCalled()
  start.mockResolvedValue({ reason: 'busy' })
  return { ...chat, row, field }
}

// A hat den Auftrag gesendet und vor dem Schließen nur den Nachfolger gesichert.
function sentInOtherWindow(server: PendingChat['server'], commandId: string) {
  const { snapshot, history } = started(commandId, first.text, [...files, replyQuote])
  const { sessionId, runId } = snapshot
  const completion = { kind: 'completed' as const, sessionId, runId, sequence: snapshot.sequence + 1 }
  const finished = applyNativeEvent(snapshot, completion)
  assert(!('reason' in finished))
  const turn = history[0]!
  server.state = { snapshot: finished, history: [{ ...turn, events: [...turn.events, completion] }] }
  server.saved = { ...server.saved, revision: 'r2', items: [second] }
}

async function disconnect({ api }: PendingChat) {
  const { sessionId } = props
  api.emitFor('native.resynced', sessionId, { sessionId, disconnected: true })
  await flushPromises()
}

async function reconnect({ wrapper }: PendingChat) {
  await wrapper.get('.notice[role="alert"] button').trigger('click')
  await flushPromises()
  expect(wrapper.get('.transcript').text()).toContain(first.text)
}

it('übernimmt ohne Verbindung keinen anderswo gesendeten Auftrag erneut ins Eingabefeld', async () => {
  const chat = await windowWithPausedRow()
  const { wrapper, row, field, server, start } = chat
  await disconnect(chat)
  sentInOtherWindow(server, row.id)
  const recover = wrapper.find<HTMLButtonElement>('section.queue li:first-child .recover')
  if (recover.exists() && !recover.element.disabled) await recover.trigger('click')
  expect.soft(field.element.value).toBe('')

  await reconnect(chat)
  const local = wrapper.find('.queue .local')
  if (local.exists()) await local.trigger('click')
  expect.soft(field.element.value).toBe('')
  expect.soft(wrapper.find('form .quote').exists()).toBe(false)
  expect.soft(wrapper.findAll('form .remove-reference')).toHaveLength(0)
  const send = wrapper.get<HTMLButtonElement>('form .send')
  expect.soft(send.element.disabled).toBe(true)
  if (!send.element.disabled) await wrapper.get('form').trigger('submit')
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(start).not.toHaveBeenCalled()
  paused(wrapper, [second.text])
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  expect(server.saved).toMatchObject({ text: '', quote: '', references: [], items: [second] })
})

it('sperrt nach Wiederverbindung die anderswo übernommene Zeile schon vor der Antwort auf die Sicherung', async () => {
  const chat = await windowWithPausedRow()
  const { wrapper, row, field, api, server, start } = chat
  const saving = deferred<{ reason: 'busy' }>()
  api.native.saveDraft.mockReturnValueOnce(saving.promise)
  try {
    await field.setValue(input)
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.saveDraft).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        previous: server.saved.revision,
        draft: expect.objectContaining({ text: input, items: [row, second] })
      })
    )
    await disconnect(chat)
    // Nach der Übernahme ins Formular sendet A unter einer neuen Kennung.
    sentInOtherWindow(server, 'aus-dem-formular')
    await reconnect(chat)
    const next = wrapper.get<HTMLButtonElement>('.queue .next')
    expect.soft(next.element.disabled).toBe(true)
    await next.trigger('click')
    await flushPromises()
    expect.soft(start).not.toHaveBeenCalled()
    expect(field.element.value).toBe(input)
  } finally {
    saving.resolve({ reason: 'busy' })
  }
  await flushPromises()
  await wrapper.get('.queue .local').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(field.element.value).toBe(input)
  paused(wrapper, [second.text])
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  expect(server.saved).toMatchObject({ text: input, items: [second] })
  expect(start).not.toHaveBeenCalled()
})

it('erkennt beim Wiederverbinden die eigene Zeile mit neuer Kennung schon vor der Schreibantwort', async () => {
  const { wrapper, row, api, server, start } = await windowWithPausedRow()
  const saving = deferred<void>()
  api.answer(native.saveDraft, async ({ draft }) => {
    server.saved = draft
    await saving.promise
    return { value: true }
  })
  try {
    await editQueued(wrapper, reworded)
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.saveDraft).toHaveBeenCalledOnce()
    expect(server.saved.revision).not.toBe('r1')
    expect(server.saved.items[0]?.id).not.toBe(row.id)
    expect(server.saved.items[0]?.text).toBe(reworded)
    const { sessionId } = props
    api.emitFor('native.resynced', sessionId, { sessionId, reload: true })
    await flushPromises()
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    paused(wrapper, [reworded, second.text])
  } finally {
    saving.resolve()
  }
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  expect(start).not.toHaveBeenCalled()
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(wrapper.get<HTMLButtonElement>('.queue .next').element.disabled).toBe(false)
  paused(wrapper, [reworded, second.text])
})
