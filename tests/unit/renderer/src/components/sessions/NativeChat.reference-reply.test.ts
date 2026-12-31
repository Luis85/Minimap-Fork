/**
 * Zu viele Verweise im offenen Chat, beim Schließen und Wiederöffnen oder nach dem Einfügen
 * des Seitenzitats in der rechten Seitenleiste (native-agent-sessions/127).
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import RightSidebarReading from '@src/renderer/src/components/frame/RightSidebarReading.vue'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { usePageContextStore } from '@src/renderer/src/stores/page-context'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { native } from '@src/shared/contract/native'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { session } from '@tests/unit/builders'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, id, initial, link } from './native-chat-context-world'
import { editQueued, heldStart, paused, props, started, task } from './native-chat-late-start-world'
import { files, refusal, refuseWithPause, replyQuote, withBase } from './native-chat-reference-refusal'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const { sessionId } = props
const first = { ...task('Prüfe die Notizen', 'a'), quote: replyQuote.text, references: files }
const second = task('Lies das Projektziel', 'b')
const warning = 'Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.'
const workContext = { id, ...attached }

async function pendingStart() {
  const chat = await heldStart({ items: [first, second] })
  await withBase(chat)
  const { wrapper, start } = chat
  paused(wrapper, [first.text, second.text])
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      commandId: first.id,
      prompt: first.text,
      references: [...files, replyQuote],
      workContext
    })
  )
  return chat
}

async function closeDuringStart() {
  const chat = await pendingStart()
  const { wrapper, server } = chat
  wrapper.unmount()
  await flushPromises()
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

const input = 'Vergleiche danach die Überschriften'
const file = 'Plan.md'
type PendingChat = Awaited<ReturnType<typeof pendingStart>>

function expectWaitingItems({ server }: PendingChat) {
  const waiting = { ...first, id: server.saved.items[0]!.id }
  expect(server.saved.items).toEqual([waiting, second])
  return waiting
}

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
  expect(editing.asking?.message).toContain(file)

  await refuseWithPause(chat)
  expect(editing.asking?.message).toContain(file)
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
    wrapper.unmount()
    await flushPromises()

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
  expect(editing.asking?.message).toContain(file)
  editing.asking!.resolve('discard')
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: true })
  wrapper.unmount()
  await flushPromises()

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
  expect(editing.asking?.message).toContain(file)
  editing.asking!.resolve('discard')
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledTimes(2)
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 2, allowed: true })
  wrapper.unmount()
  await flushPromises()

  expect(server.saved.text).toBe(input)
  expect(manualStart(expectWaitingItems(chat).id)).toBe(true)
  expect(start).toHaveBeenCalledOnce()
})

async function reopenInSplitTab() {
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
  editing.register(filePane, {
    path: file,
    name: file,
    isDirty: () => true,
    canAutoSave: () => true,
    save: saveFile,
    autoSave,
    snapshot: () => ({ draft: 'Ergänzung', base: { text: '', hash: 'h1' } })
  })
  return { chat: { ...chat, wrapper }, view, tabs, tab, chatPane, filePane, editing, saveFile, autoSave }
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
  expect(editing.asking?.message).toContain(file)
  if (!empty) await receiveRefusal(chat)
  expect(editing.asking?.message).toContain(file)
  editing.asking!.resolve(empty ? 'save' : 'cancel')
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

it('verwirft beim Schließen des Tabs den Chattext auch dann, wenn ein früherer Workspacewechsel scheitert', async () => {
  const { chat, view, tabs, tab, editing, autoSave } = await reopenInSplitTab()
  const { api, wrapper, server, start } = chat
  const saving = deferred<boolean>()
  autoSave.mockReturnValueOnce(saving.promise)
  const switching = view.switchWorkspace(undefined)
  await flushPromises()
  expect(editing.asking?.message).toContain(file)
  editing.asking!.resolve('save')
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
  expect(editing.asking?.message).toContain(file)
  editing.asking!.resolve('discard')
  expect(await closing).toBe(true)
  wrapper.unmount()
  await flushPromises()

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
  wrapper.unmount()
  await flushPromises()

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
  other.unmount()
  await flushPromises()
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

const pageQuote = { kind: 'quote', text: 'Was ich gerade sehe:\nAlle Sessions' }

async function sidebar(fileCount: 48 | 49) {
  const api = fakeApi()
  const draft = {
    revision: 'r1',
    items: [],
    text: first.text,
    quote: first.quote,
    references: files.slice(0, fileCount)
  }
  api.answer(native.snapshot, () => ({ value: { ...initial, draft } }))
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [{ id: first.options.model, efforts: [], defaultEffort: null }],
      features: { stream: 'confirmed', sandbox: 'confirmed', references: 'confirmed', attachments: 'confirmed' },
      profiles: ['read-only']
    }
  }))
  api.answer(native.saveDraft, () => ({ value: true }))
  api.answer(native.start, () => refusal)
  const current = session({ id: sessionId, kind: 'native', status: 'free', location: 'app' })
  const view = mountWithApp(RightSidebarReading, { props: { session: current, sessions: [current] }, api })
  await withBase(view)
  const { wrapper, pinia } = view
  await vi.waitFor(() => expect(wrapper.find('form .page-chip').exists()).toBe(true))
  expect(wrapper.get('form .page-chip').attributes('aria-pressed')).toBe('true')
  expect(usePageContextStore(pinia).context.file).toBeUndefined()
  expect(wrapper.get('form .send').attributes('aria-label')).toBe('Mit Kontext senden')
  expect(wrapper.findAll('form .attached')).toHaveLength(fileCount)
  expect(api.native.start).not.toHaveBeenCalled()

  async function submit(selected: typeof files, attempt: number) {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const references = selected.length === 49 ? [...selected, replyQuote] : [...selected, pageQuote, replyQuote]
    expect(api.native.start).toHaveBeenCalledTimes(attempt)
    expect(api.native.start).toHaveBeenLastCalledWith(
      expect.objectContaining({ sessionId, prompt: first.text, references, workContext })
    )
    expect(wrapper.find('.notice[role="alert"]').exists()).toBe(true)
    expect(wrapper.get('.notice[role="alert"]').text()).toContain(warning)
    expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(first.text)
    expect(wrapper.get('form .quote span').text()).toBe(replyQuote.text)
    expect(wrapper.get('.native-work-context .attachment [role="status"]').text()).toBe(
      'Angehängt · Noch nicht gesendet'
    )
  }
  return { wrapper, submit }
}

it('zeigt beim ersten Senden aus der Seitenleiste auch das unmittelbar ergänzte Seitenzitat in der Anzahl', async () => {
  const { submit } = await sidebar(48)
  await submit(files.slice(0, 48), 1)
})

it('meldet erneut 51, wenn nach der Abwahl einer Datei erstmals das Seitenzitat hinzukommt', async () => {
  const { wrapper, submit } = await sidebar(49)
  await submit(files, 1)
  await wrapper.get('form .remove-reference').trigger('click')
  expect(wrapper.findAll('form .attached')).toHaveLength(48)
  expect(wrapper.text()).not.toContain(warning)
  await submit(files.slice(1), 2)
})
