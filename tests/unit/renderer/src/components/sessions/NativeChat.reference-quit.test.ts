/** Verweisablehnung beim Beenden der App mit zwei Fenstern (native-agent-sessions/127). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { native } from '@src/shared/contract/native'
import { workContexts } from '@src/shared/contract/work-contexts'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import type { QueuePause } from '@src/shared/sessions/native-queue-pause'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { link } from './native-chat-context-world'
import { paused, props, started } from './native-chat-late-start-world'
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
  warning,
  withBase
} from './native-chat-reference-refusal'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

function expectRefusedRow({ wrapper }: PendingChat) {
  paused(wrapper, [first.text, second.text])
  const row = wrapper.get('section.queue li')
  expect.soft(row.findAll('[role="status"]').map((notice) => notice.text())).toEqual([warning])
}

function expectPausedDraft(chat: PendingChat, pausedId: string) {
  const { api, wrapper, server, start } = chat
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(server.saved.text).toBe('')
  expect(api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
  expect(expectWaitingItems(chat).id).toBe(pausedId)
  expect(start).toHaveBeenCalledOnce()
}

async function sendWithoutBase(chat: PendingChat, pausedId: string) {
  const { api, wrapper, server, start } = chat
  api.answer(workContexts.detachSession, () => {
    api.workContexts.sessions.mockResolvedValue({
      value: { links: [{ ...link, role: 'none', attached: undefined }], uses: [] }
    })
    return { value: true }
  })
  await wrapper.get('.native-work-context .attachment .remove').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(api.workContexts.detachSession).toHaveBeenCalledExactlyOnceWith({ session: props.sessionId })
  expect(wrapper.find('.native-work-context .attachment').exists()).toBe(false)
  expectPausedDraft(chat, pausedId)

  const references = [...files, replyQuote]
  api.answer(native.start, ({ commandId, prompt }) => ({ value: started(commandId, prompt, references) }))
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  expect.soft(start).toHaveBeenLastCalledWith({
    sessionId: props.sessionId,
    commandId: pausedId,
    prompt: first.text,
    options: first.options,
    references
  })
  expect.soft(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(wrapper.findAll('section.queue li p').map((row) => row.text())).toEqual([second.text])
  expect(server.saved.items).toEqual([second])
}

async function askToQuit(chat: PendingChat) {
  const { api, pinia, wrapper } = chat
  const { saveDraft } = api.native
  const editing = useEditingStore(pinia)
  editing.follow()
  await wrapper.get('form textarea').setValue(input)
  saveDraft.mockResolvedValueOnce({ reason: 'storage' })
  api.emit('app.leaveRequested', 1)
  await flushPromises()
  expect(saveDraft).toHaveBeenCalledOnce()
  expect(saveDraft.mock.calls[0]![0].draft.text).toBe(input)
  expect(editing.asking?.message).toBe('Chatentwurf nicht gespeichert')
}

function expectApproval({ api }: PendingChat) {
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: true })
}

async function discardAndApprove(chat: PendingChat) {
  const { api, pinia } = chat
  const editing = useEditingStore(pinia)
  expect(api.app.answerLeave).not.toHaveBeenCalled()
  editing.asking!.resolve('discard')
  await flushPromises()
  expectApproval(chat)
}

it.each(['vor', 'nach'])(
  'zeigt in A bei Abbruch in B die Ablehnung weiter (Antwort %s der Zustimmung in A)',
  async (when) => {
    const chat = await pendingStart()
    await askToQuit(chat)
    const earlyPause = when === 'vor' ? await refuseWithPause(chat) : undefined
    await discardAndApprove(chat)

    // Der Hauptprozess fragt nun B. Bricht B ab, bleibt A ohne weitere Nachricht geöffnet.
    const pause = earlyPause ?? (await refuseWithPause(chat))
    await vi.advanceTimersByTimeAsync(180)
    expectRefusedRow(chat)
    expect(manualStart(pause.id)).toBe(true)
    expectPausedDraft(chat, pause.id)

    await sendWithoutBase(chat, pause.id)
  }
)

it('behält nach später Ablehnung und Kaltstart die Pause ohne den verworfenen Text', async () => {
  const chat = await pendingStart()
  await askToQuit(chat)
  await discardAndApprove(chat)
  const pause = await refuseWithPause(chat)
  window.dispatchEvent(new Event('pagehide'))
  await flushPromises()
  chat.wrapper.unmount()
  await vi.advanceTimersByTimeAsync(180)

  const reopened = mountWithApp(NativeChat, { props, api: chat.api })
  await withBase(reopened)
  expect(reopened.wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('')
  paused(reopened.wrapper, [first.text, second.text])
  expect(manualStart(pause.id)).toBe(true)
  expectPausedDraft({ ...chat, wrapper: reopened.wrapper }, pause.id)
})

const continued = input + ' und die Fußnoten'

async function continueWriting({ wrapper }: PendingChat) {
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  expect(field.element.value).toBe(input)
  await field.setValue(continued)
}

async function expectContinued(chat: PendingChat, pause: QueuePause) {
  const { wrapper, api, server, start } = chat
  await vi.advanceTimersByTimeAsync(180)
  expectApproval(chat)
  expect.soft(wrapper.find('.queue .stored').exists()).toBe(false)
  expect.soft(server.saved.text).toBe(continued)
  expect.soft(api.native.saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous: pause.revision }))
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(manualStart(pause.id)).toBe(true)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(continued)
  expectRefusedRow(chat)
  expect(start).toHaveBeenCalledOnce()
}

it.each(['vor', 'nach'])('sichert nach dem lokalen Ja die neue Eingabe %s der bestätigten Pause', async (when) => {
  const chat = await pendingStart()
  await askToQuit(chat)
  await discardAndApprove(chat)
  if (when === 'vor') await continueWriting(chat)
  const pause = await refuseWithPause(chat)
  if (when === 'nach') await continueWriting(chat)
  await expectContinued(chat, pause)
})

it('behält die Ablehnung beim Weiterschreiben, wenn das Speichern der Datei gelingt', async () => {
  const chat = await pendingStart()
  const editing = useEditingStore(chat.pinia)
  const saving = deferred<void>()
  let dirty = true
  const save = vi.fn(async () => {
    await saving.promise
    dirty = false
    return true
  })
  const file = 'Plan.md'
  editing.register('p2', {
    path: file,
    name: file,
    isDirty: () => dirty,
    canAutoSave: () => false,
    autoSave: async () => false,
    save,
    snapshot: () => (dirty ? { draft: 'Ergänzung', base: { text: '', hash: 'h1' } } : undefined)
  })
  await askToQuit(chat)
  const pause = await refuseWithPause(chat)
  editing.asking!.resolve('discard')
  await flushPromises()
  expect(editing.asking?.message).toContain(file)
  editing.asking!.resolve('save')
  await flushPromises()
  expect(save).toHaveBeenCalledOnce()
  await continueWriting(chat)
  await vi.advanceTimersByTimeAsync(180)
  expect(chat.api.app.answerLeave).not.toHaveBeenCalled()
  // Auch während der Dateisicherung ist die vom Kern angehaltene Zeile
  // keine andere Fassung, die der Nutzer erst auswählen müsste.
  expect.soft(chat.wrapper.find('.queue .stored').exists()).toBe(false)
  expect.soft(chat.wrapper.find('.queue .local').exists()).toBe(false)
  saving.resolve()
  await flushPromises()
  await expectContinued(chat, pause)
})
