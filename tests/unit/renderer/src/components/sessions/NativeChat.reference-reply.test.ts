/** Zu viele Verweise im offenen Chat, beim Schließen und Wiederöffnen (native-agent-sessions/127). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { native } from '@src/shared/contract/native'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, id, link } from './native-chat-context-world'
import { editQueued, paused, props, started } from './native-chat-late-start-world'
import * as reference from './native-chat-reference-refusal'

type PendingChat = reference.PendingChat
const { files, first, input, replyQuote, second, warning, workContext } = reference
const { expectWaitingItems, pendingStart, refusal, refuseWithPause, withBase } = reference

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const { sessionId } = props

function closeChat(wrapper: PendingChat['wrapper']) {
  wrapper.unmount()
  return flushPromises()
}

async function closeDuringStart() {
  const chat = await pendingStart()
  const { wrapper, server } = chat
  await closeChat(wrapper)
  expect(server.saved.items).toEqual([first, second])
  return chat
}

async function reopenDuringStart() {
  const chat = await closeDuringStart()
  const wrapper = mountWithApp(NativeChat, { props, api: chat.api, pinia: chat.pinia }).wrapper
  await flushPromises()
  return { ...chat, wrapper }
}

it('sichert die späte Ablehnung nach dem Wiederöffnen im selben Fenster einmal und ohne Entwurfskonflikt', async () => {
  const chat = await reopenDuringStart()
  const { api, wrapper: reopened, start } = chat
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  await receiveRefusal(chat)

  expect.soft(api.native.saveDraft).toHaveBeenCalledOnce()
  expect(reopened.find('.queue .stored').exists()).toBe(false)
  paused(reopened, [first.text, second.text])
  expect(manualStart(expectWaitingItems(chat).id)).toBe(true)
  expect(start).toHaveBeenCalledOnce()
})

const file = 'Plan.md'

async function prepareFailedLeave({ wrapper, api }: PendingChat) {
  await wrapper.get('form textarea').setValue(input)
  api.native.saveDraft.mockResolvedValueOnce({ reason: 'storage' })
}

function expectChatQuestion({ api, pinia }: PendingChat) {
  const { saveDraft } = api.native
  const question = useEditingStore(pinia).asking
  expect(saveDraft).toHaveBeenCalledOnce()
  expect(saveDraft.mock.calls[0]![0].draft.text).toBe(input)
  expect(question?.message).toBe('Chatentwurf nicht gespeichert')
  return question!
}

function expectFileQuestion(editing: ReturnType<typeof useEditingStore>) {
  expect(editing.asking?.message).toContain(file)
  return editing.asking!
}

async function receiveRefusal({ reply }: PendingChat) {
  reply.resolve(refusal)
  await vi.advanceTimersByTimeAsync(180)
}

async function reachFirstWindowQuestion(chat: PendingChat) {
  await prepareFailedLeave(chat)
  const { api, pinia } = chat
  const editing = useEditingStore(pinia)
  editing.follow()
  editing.addLeaveCheck(
    async () => (await editing.askUnsaved(file)) === 'discard',
    () => true
  )
  api.emit('app.leaveRequested', 1)
  await flushPromises()
  return { editing, question: expectChatQuestion(chat) }
}

async function reachSecondLeaveQuestion(chat: PendingChat) {
  const { editing, question } = await reachFirstWindowQuestion(chat)
  question.resolve('discard')
  await flushPromises()
  expectFileQuestion(editing)

  await refuseWithPause(chat)
  expectFileQuestion(editing)
  expect(chat.api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
  return editing
}

it.each([
  { state: 'im geöffneten Chat', open: pendingStart },
  { state: 'nach dem Wiederöffnen', open: reopenDuringStart }
])(
  'sichert $state bei später Ablehnung während einer weiteren Rückfrage keinen verworfenen Eingabetext',
  async ({ open }) => {
    const chat = await open()
    const { wrapper, api, server, start } = chat
    const editing = await reachSecondLeaveQuestion(chat)
    editing.asking!.resolve('discard')
    await flushPromises()
    expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: true })
    await closeChat(wrapper)

    expect(server.saved.text).toBe('')
    expect(api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
    expect(start).toHaveBeenCalledOnce()
    await reopenAndFinishSecond(chat)
  }
)

it('sichert bei einer Ablehnung während der ersten Rückfrage keinen danach verworfenen Eingabetext', async () => {
  const chat = await pendingStart()
  const { wrapper, api, server, start } = chat
  const { editing, question } = await reachFirstWindowQuestion(chat)
  await refuseWithPause(chat)
  expect(editing.asking?.id).toBe(question.id)
  question.resolve('discard')
  await flushPromises()
  expectFileQuestion(editing).resolve('discard')
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: true })
  await closeChat(wrapper)

  expect.soft(server.saved.text).toBe('')
  expect(api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
  expect(start).toHaveBeenCalledOnce()
  await reopenAndFinishSecond(chat)
})

it('behält nach Abbruch der zweiten Rückfrage den Chatentwurf und zeigt die abgelehnte Zeile', async () => {
  const chat = await pendingStart()
  const { wrapper, api, server, start } = chat
  const editing = await reachSecondLeaveQuestion(chat)
  editing.asking!.resolve('cancel')
  await flushPromises()

  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: false })
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  expect.soft(wrapper.findAll('section.queue li [role="status"]').map((notice) => notice.text())).toEqual([warning])
  paused(wrapper, [first.text, second.text])
  expect(wrapper.get('.queue .next').attributes('disabled')).toBeUndefined()
  expect(start).toHaveBeenCalledOnce()

  await vi.advanceTimersByTimeAsync(180)
  api.emit('app.leaveRequested', 2)
  await flushPromises()
  expectFileQuestion(editing).resolve('discard')
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledTimes(2)
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 2, allowed: true })
  await closeChat(wrapper)

  expect(server.saved.text).toBe(input)
  expect(manualStart(expectWaitingItems(chat).id)).toBe(true)
  expect(start).toHaveBeenCalledOnce()
})

async function reopenInSplitTab(isDirty = () => true) {
  const chat = await closeDuringStart()
  const { api, pinia } = chat
  const view = useViewStore(pinia)
  const tabs = useViewTabsStore(pinia)
  await tabs.newWorkspaceTab()
  await view.navigate([
    { type: 'open', content: { kind: 'session', id: sessionId, reading: false }, edge: 'right' },
    { type: 'open', content: { kind: 'file', path: file }, edge: 'right' }
  ])
  const tab = tabs.frontTab!.id
  const chatPane = tabs.paneOfSession(sessionId)!
  const filePane = tabs.paneOfFile(file)!
  expect(view.panes.map(({ id }) => id)).toEqual([chatPane, filePane])
  const wrapper = mountWithApp(NativeChat, { props: { ...props, pane: chatPane }, api, pinia }).wrapper
  await flushPromises()

  const editing = useEditingStore(pinia)
  useSettingsStore(pinia).set('autoSave', false)
  const saveFile = vi.fn(async () => true)
  const autoSave = vi.fn(async () => false)
  const guard = {
    path: file,
    name: file,
    isDirty,
    canAutoSave: () => true,
    save: saveFile,
    autoSave,
    snapshot: () => ({ draft: 'Ergänzung', base: { text: '', hash: 'h1' } })
  }
  editing.register(filePane, guard)
  return { chat: { ...chat, wrapper }, view, tabs, tab, chatPane, filePane, editing, saveFile, autoSave, guard }
}

it.each([
  { action: 'die Dateirückfrage das Schließen des geteilten Tabs abbricht', empty: false },
  { action: 'das Speichern der Datei beim Öffnen einer leeren Anordnung fehlschlägt', empty: true }
])('behält die späte Ablehnung, wenn $action', async ({ empty }) => {
  const { chat, view, tabs, tab, chatPane, filePane, editing, saveFile, autoSave } = await reopenInSplitTab()
  const { wrapper, start } = chat
  await prepareFailedLeave(chat)
  const leaving = empty ? view.switchWorkspace(undefined) : tabs.closeTab(tab)
  await flushPromises()
  const question = expectChatQuestion(chat)
  if (empty) {
    await receiveRefusal(chat)
    expect(editing.asking?.id).toBe(question.id)
  }
  question.resolve('discard')
  await flushPromises()
  expectFileQuestion(editing)
  if (!empty) await receiveRefusal(chat)
  expectFileQuestion(editing).resolve(empty ? 'save' : 'cancel')
  expect(await leaving).toBe(false)
  expect(tabs.frontTab?.id).toBe(tab)
  expect(view.panes.map(({ id }) => id)).toEqual([chatPane, filePane])
  expect(saveFile).not.toHaveBeenCalled()
  expect(autoSave).toHaveBeenCalledTimes(empty ? 1 : 0)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  expect.soft(wrapper.findAll('section.queue li [role="status"]').map((notice) => notice.text())).toEqual([warning])

  await vi.advanceTimersByTimeAsync(180)
  expect(manualStart(expectWaitingItems(chat).id)).toBe(true)
  expect(start).toHaveBeenCalledOnce()
})

it('behält die späte Ablehnung, wenn eine weitere Datei das Schließen des Tabs verhindert', async () => {
  let dirty = true
  const { chat, view, tabs, tab, chatPane, editing, saveFile, guard } = await reopenInSplitTab(() => dirty)
  const saving = deferred<boolean>()
  saveFile.mockReturnValueOnce(saving.promise)
  await prepareFailedLeave(chat)
  const closing = tabs.closeTab(tab)
  await flushPromises()
  expectChatQuestion(chat).resolve('discard')
  await flushPromises()
  expectFileQuestion(editing).resolve('save')
  await flushPromises()
  expect(saveFile).toHaveBeenCalledOnce()
  const pause = await refuseWithPause(chat)

  const path = 'Neu.txt'
  expect(await view.navigate({ type: 'split', edge: 'bottom', content: { kind: 'file', path } })).toBe(true)
  editing.register(tabs.paneOfFile(path)!, { ...guard, path, name: path, isDirty: () => true })
  expect(editing.hasUnsaved([tabs.paneOfFile(path)!])).toBe(true)
  dirty = false
  saving.resolve(true)
  expect(await closing).toBe(false)
  expect(tabs.frontTab?.id).toBe(tab)
  await vi.advanceTimersByTimeAsync(180)
  expect(chat.wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  expect.soft(chat.wrapper.findAll('section.queue li [role="status"]')[0]?.text()).toBe(warning)
  const { api, pinia } = chat
  const queueId = () => useNativeChatStore(pinia).existing(sessionId)?.queue.items[0]?.id
  expect.soft(queueId()).toBe(pause.id)
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(manualStart(pause.id)).toBe(true)
  expect.soft(chat.server.saved.text).toBe(input)
  expect(chat.start).toHaveBeenCalledOnce()

  expect(await tabs.newWorkspaceTab()).toBe(true)
  expect(tabs.mountedTabs.map(({ id }) => id)).toEqual([tabs.frontTab!.id])
  expect(tabs.frontTab?.id).not.toBe(tab)
  expect(tabs.frontTab?.kind).toBe('workspace')
  await closeChat(chat.wrapper)
  expect(await tabs.showTab(tab)).toBe(true)
  expect(tabs.mountedTabs.map(({ id }) => id)).toEqual([tab])
  expect(tabs.inFront(chatPane)).toBe(true)
  const { wrapper } = mountWithApp(NativeChat, { props: { ...props, pane: chatPane }, api, pinia })
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  paused(wrapper, [first.text, second.text])
  expect(queueId()).toBe(pause.id)
  expect.soft(chat.server.saved.text).toBe(input)
  expect(chat.start).toHaveBeenCalledOnce()
})

async function typeWhileSavingFile<T>(refuse: (chat: PendingChat) => Promise<T>) {
  const { chat, view, editing, autoSave } = await reopenInSplitTab()
  const saving = deferred<boolean>()
  autoSave.mockReturnValueOnce(saving.promise)
  await prepareFailedLeave(chat)
  const switching = view.switchWorkspace(undefined)
  await flushPromises()
  const question = expectChatQuestion(chat)
  const pause = await refuse(chat)
  expect(editing.asking?.id).toBe(question.id)
  question.resolve('discard')
  await flushPromises()
  expectFileQuestion(editing).resolve('save')
  await flushPromises()
  expect(autoSave).toHaveBeenCalledOnce()

  const field = chat.wrapper.get<HTMLTextAreaElement>('form textarea')
  await field.setValue('Neuer Text')
  return { chat, field, saving, switching, pause }
}

it('behält beim Weiterschreiben während der Dateisicherung die Ablehnung nach gescheitertem Workspacewechsel', async () => {
  const { chat, field, saving, switching } = await typeWhileSavingFile(receiveRefusal)
  saving.resolve(false)
  expect(await switching).toBe(false)
  await vi.advanceTimersByTimeAsync(180)
  expect
    .soft(chat.wrapper.findAll('section.queue li [role="status"]').map((notice) => notice.text()))
    .toEqual([warning])
  expect.soft(manualStart(expectWaitingItems(chat).id)).toBe(true)
  expect(field.element.value).toBe('Neuer Text')
  expect(chat.server.saved.text).toBe('Neuer Text')
  expect(chat.start).toHaveBeenCalledOnce()
})

it.each(['erst nach', 'vor'])(
  'sichert die neue Eingabe, wenn die bestätigte Pause %s dem gescheiterten Wechsel nachgelesen wird',
  async (when) => {
    const { chat, saving, switching, pause } = await typeWhileSavingFile(refuseWithPause)
    const { api, server, wrapper, start } = chat
    const { snapshot, saveDraft } = api.native
    const reads = snapshot.mock.calls.length
    const reading = deferred<Awaited<ReturnType<typeof snapshot>>>()
    snapshot.mockReturnValueOnce(reading.promise)
    await vi.advanceTimersByTimeAsync(180)
    expect(saveDraft).toHaveBeenNthCalledWith(2, expect.objectContaining({ previous: pause.previous }))
    expect(snapshot).toHaveBeenCalledTimes(reads + 1)
    const draft = server.saved
    expect(draft.revision).toBe(pause.revision)

    const answer = { value: { ...server.state, draft } }
    if (when === 'vor') {
      reading.resolve(answer)
      await flushPromises()
    }
    saving.resolve(false)
    expect(await switching).toBe(false)
    if (when === 'erst nach') reading.resolve(answer)
    await vi.advanceTimersByTimeAsync(180)
    expect.soft(wrapper.find('.queue .stored').exists()).toBe(false)
    expect.soft(server.saved.text).toBe('Neuer Text')
    expect(saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous: pause.revision }))
    expect(expectWaitingItems(chat).id).toBe(pause.id)
    expect(manualStart(pause.id)).toBe(true)
    paused(wrapper, [first.text, second.text])
    expect(start).toHaveBeenCalledOnce()
  }
)

it('verwirft beim Schließen des Tabs den Chattext auch dann, wenn ein früherer Workspacewechsel scheitert', async () => {
  const { chat, view, tabs, tab, editing, autoSave } = await reopenInSplitTab()
  const { api, wrapper, server, start } = chat
  const saving = deferred<boolean>()
  autoSave.mockReturnValueOnce(saving.promise)
  const switching = view.switchWorkspace(undefined)
  await flushPromises()
  expectFileQuestion(editing).resolve('save')
  await flushPromises()
  expect(autoSave).toHaveBeenCalledOnce()
  expect(api.native.saveDraft).not.toHaveBeenCalled()

  await prepareFailedLeave(chat)
  const closing = tabs.closeTab(tab)
  await flushPromises()
  expectChatQuestion(chat).resolve('discard')
  await flushPromises()
  await receiveRefusal(chat)
  saving.resolve(false)
  expect(await switching).toBe(false)
  await flushPromises()
  expectFileQuestion(editing).resolve('discard')
  expect(await closing).toBe(true)
  await closeChat(wrapper)

  expect.soft(server.saved.text).toBe('')
  expect(api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
  expect(start).toHaveBeenCalledOnce()
})

it('sichert die späte Ablehnung nach erneutem Schließen mit dem zuletzt gesicherten Eingabetext', async () => {
  const chat = await reopenDuringStart()
  const { wrapper, api, server, start } = chat
  await wrapper.get('form textarea').setValue(input)
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  expect(server.saved.text).toBe(input)
  expect(server.saved.items).toEqual([first, second])
  await closeChat(wrapper)

  await receiveRefusal(chat)
  expect(server.saved.text).toBe(input)
  expect(manualStart(expectWaitingItems(chat).id)).toBe(true)
  expect(start).toHaveBeenCalledOnce()
})

async function reopenAndFinishSecond(chat: PendingChat) {
  const { api, server, start } = chat
  const waiting = expectWaitingItems(chat)
  const reopened = mountWithApp(NativeChat, { props, api })
  await withBase(reopened)
  const { wrapper } = reopened
  paused(wrapper, [first.text, second.text])
  expect(start).toHaveBeenCalledOnce()
  await wrapper.get('section.queue .down').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([second, waiting])

  // Mit B geht der Grundkontext hinaus. A passt nun mit 50 Verweisen, blieb aber abgelehnt.
  const accepted = started(second.id, second.text)
  api.answer(native.start, () => ({ value: accepted }))
  api.workContexts.sessions.mockResolvedValue({
    value: {
      links: [{ ...link, attached: undefined }],
      uses: [
        { session: sessionId, contextId: id, revision: attached.revision, commandId: second.id, at: 2, outcome: 'sent' }
      ]
    }
  })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ commandId: second.id, prompt: second.text, workContext })
  )
  api.answer(native.start, () => ({ reason: 'busy' }))
  api.emitFor('native.updated', sessionId, {
    kind: 'completed',
    sessionId,
    runId: accepted.snapshot.runId,
    sequence: 2
  })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  paused(wrapper, [first.text])
  expect(server.saved.items).toEqual([waiting])
  expect(manualStart(waiting.id)).toBe(true)
  expect(server.saved.text).toBe('')
  return { wrapper, waiting }
}

it('hält die erst nach dem Schließen abgelehnte Zeile auch nach Kaltstart und vorgezogenem Auftrag an', async () => {
  const chat = await closeDuringStart()
  await receiveRefusal(chat)
  const { wrapper, waiting } = await reopenAndFinishSecond(chat)
  const { start } = chat
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(3)
  expect(start).toHaveBeenLastCalledWith({
    sessionId,
    commandId: waiting.id,
    prompt: first.text,
    options: first.options,
    references: [...files, replyQuote]
  })
})

it('überschreibt bei später Ablehnung nach dem Schließen keine inzwischen anderswo gespeicherte Bearbeitung', async () => {
  const { api, reply, server, start } = await closeDuringStart()
  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  const text = 'Nur die Überschriften vergleichen'
  await editQueued(other, text)
  await vi.advanceTimersByTimeAsync(180)
  await closeChat(other)
  const foreign = structuredClone(server.saved)
  expect(foreign.items).toEqual([{ ...first, text, id: expect.any(String) }, second])
  expect(foreign.items[0]!.id).not.toBe(first.id)
  reply.resolve(refusal)
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toEqual(foreign)

  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  paused(reopened, [text, second.text])
  expect(reopened.text()).not.toContain(warning)
  expect(start).toHaveBeenCalledOnce()
})
