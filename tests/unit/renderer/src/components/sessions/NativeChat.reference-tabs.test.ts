/** Ein Tabwechsel während der Dateisicherung darf dem Ausgang des Schließversuchs nicht vorgreifen. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { paused, props } from './native-chat-late-start-world'
import { expectWaitingItems, first, input, refuseWithPause, second, warning } from './native-chat-reference-refusal'
import {
  closeChat,
  closeDuringStart,
  expectChatQuestion,
  expectFileQuestion,
  file,
  prepareFailedLeave,
  reopenInSplitTab
} from './native-chat-reference-tabs'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const { sessionId } = props

async function parkWhileSaving(moveChat = false) {
  let dirty = true
  const split = await reopenInSplitTab(() => dirty)
  const { chat, tabs, tab, filePane, editing, saveFile, guard } = split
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
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(manualStart(pause.id)).toBe(true)
  expect(chat.wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  expect(editing.asking).toBeUndefined()

  // LayoutArea hängt beide Felder des bisherigen Workspace ab.
  if (moveChat) expect(await tabs.moveToTab(split.chatPane)).toBe(true)
  else expect(await tabs.newWorkspaceTab()).toBe(true)
  expect(tabs.mountedTabs.map(({ id }) => id)).toEqual([tabs.frontTab!.id])
  expect(tabs.frontTab?.id).not.toBe(tab)
  expect(tabs.frontTab?.kind).toBe('workspace')
  await closeChat(chat.wrapper)
  expect(editing.park(filePane, guard, () => tabs.paneOfFile(file) === filePane)).toBe(true)

  await vi.advanceTimersByTimeAsync(180)
  expect(tabs.tabList.map(({ id }) => id)).toContain(tab)

  function finishFile(saved: boolean) {
    dirty = !saved
    saving.resolve(saved)
    return closing
  }
  return { ...split, pause, finishFile }
}

type ParkedTab = Awaited<ReturnType<typeof parkWhileSaving>>

function expectInputUnwritten({ chat }: ParkedTab) {
  // Nur der ursprünglich fehlgeschlagene Versuch darf den verworfenen Text enthalten.
  const later = chat.api.native.saveDraft.mock.calls.slice(1)
  expect.soft(later.map(([{ draft }]) => draft.text)).not.toContain(input)
  expect.soft(chat.server.saved.text).toBe('')
}

async function showAgain({ chat, tabs, tab, chatPane, filePane, editing, guard }: ParkedTab) {
  expect(await tabs.showTab(tab)).toBe(true)
  expect(tabs.mountedTabs.map(({ id }) => id)).toEqual([tab])
  expect(tabs.inFront(chatPane)).toBe(true)
  expect(editing.takeParked(file)?.draft).toBe('Ergänzung')
  editing.register(filePane, guard)
  const { api, pinia } = chat
  const { wrapper } = mountWithApp(NativeChat, { props: { ...props, pane: chatPane }, api, pinia })
  await flushPromises()
  return wrapper
}

const timings = [
  { state: 'im Hintergrund', early: false },
  { state: 'nach Rückkehr vor der Schreibantwort', early: true }
]

it.each(timings)(
  'behält den Chatentwurf bei Tabwechsel während einer scheiternden Dateisicherung – $state',
  async ({ early }) => {
    const split = await parkWhileSaving()
    const { chat, editing, filePane, finishFile, pause } = split
    const returned = early ? await showAgain(split) : undefined
    if (returned) await vi.advanceTimersByTimeAsync(180)
    expectInputUnwritten(split)
    expect(await finishFile(false)).toBe(false)
    expect(editing.asking).toBeUndefined()
    expect(editing.hasUnsaved([filePane])).toBe(true)
    expect(chat.start).toHaveBeenCalledOnce()

    const wrapper = returned ?? (await showAgain(split))
    await vi.advanceTimersByTimeAsync(180)
    expect.soft(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
    paused(wrapper, [first.text, second.text])
    expect.soft(wrapper.findAll('section.queue li [role="status"]').map((notice) => notice.text())).toEqual([warning])
    expect(useNativeChatStore(chat.pinia).existing(sessionId)?.queue.items[0]?.id).toBe(pause.id)
    expect(expectWaitingItems(chat).id).toBe(pause.id)
    expect.soft(chat.server.saved.text).toBe(input)
    expect(chat.start).toHaveBeenCalledOnce()
  }
)

it.each(timings)(
  'verwirft den Chatentwurf bei Tabwechsel und erfolgreicher Dateisicherung – $state',
  async ({ early }) => {
    const split = await parkWhileSaving()
    const { chat, tabs, tab, editing, finishFile, pause } = split
    const returned = early ? await showAgain(split) : undefined
    if (returned) await vi.advanceTimersByTimeAsync(180)
    expectInputUnwritten(split)
    expect(await finishFile(true)).toBe(true)
    expect(editing.asking).toBeUndefined()
    expect(tabs.tabList.map(({ id }) => id)).not.toContain(tab)
    expect(tabs.paneOfSession(sessionId)).toBeUndefined()
    if (returned) await closeChat(returned)
    await vi.advanceTimersByTimeAsync(180)
    expectInputUnwritten(split)
    expect(useNativeChatStore(chat.pinia).existing(sessionId)?.text ?? '').toBe('')
    expect(expectWaitingItems(chat).id).toBe(pause.id)
    expect(chat.start).toHaveBeenCalledOnce()
  }
)

it('bewahrt die Verwerfentscheidung beim doppelten Schließen vor der ersten Antwort', async () => {
  const { chat, tabs, tab, editing } = await reopenInSplitTab()
  const saving = deferred<{ reason: 'storage' }>()
  const { wrapper, api, start, server } = chat
  api.native.saveDraft.mockReturnValueOnce(saving.promise)
  await wrapper.get('form textarea').setValue(input)
  const closing = tabs.closeTab(tab)
  await flushPromises()
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  const again = tabs.closeTab(tab)
  await flushPromises()
  expect(editing.asking).toBeUndefined()
  expect(api.native.saveDraft).toHaveBeenCalledOnce()

  saving.resolve({ reason: 'storage' })
  await flushPromises()
  const question = expectChatQuestion(chat)
  question.resolve('discard')
  await flushPromises()
  // Auch im Fehlerfall den zweiten Dialog beantworten, um den gespeicherten
  // Entwurf nach dem Schließen des ersten Versuchs prüfen zu können.
  expect.soft(editing.asking?.message).toContain(file)
  if (editing.asking?.message === question.message) {
    editing.asking.resolve('cancel')
    await flushPromises()
  }
  expectFileQuestion(editing)
  const pause = await refuseWithPause(chat)
  expectFileQuestion(editing).resolve('discard')
  expect(await closing).toBe(true)
  expect(await again).toBe(false)
  expect(tabs.tabList.map(({ id }) => id)).not.toContain(tab)
  await closeChat(wrapper)
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
  expect.soft(server.saved.text).toBe('')
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(start).toHaveBeenCalledOnce()
})

it('sichert den verworfenen Text auch beim zweiten Schließen vor der Schreibantwort nicht', async () => {
  const split = await parkWhileSaving()
  const { chat, tab, tabs, finishFile, pause } = split
  const wrapper = await showAgain(split)
  await vi.advanceTimersByTimeAsync(180)
  expectInputUnwritten(split)
  const again = tabs.closeTab(tab)
  await flushPromises()
  expect(chat.api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
  expect(await finishFile(true)).toBe(true)
  expect(await again).toBe(false)
  expect(tabs.tabList.map(({ id }) => id)).not.toContain(tab)
  await closeChat(wrapper)
  await vi.advanceTimersByTimeAsync(180)
  expectInputUnwritten(split)
  expect(useNativeChatStore(chat.pinia).existing(sessionId)?.text ?? '').toBe('')
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(chat.start).toHaveBeenCalledOnce()
})

it('behält den in einen anderen Tab verschobenen Chat beim Schließen des Dateitabs', async () => {
  const split = await parkWhileSaving(true)
  const { chat, tab, chatPane, tabs, finishFile, pause } = split
  const { api, pinia } = chat
  const moved = tabs.frontTab!.id
  expect(tabs.paneOfSession(sessionId)).toBe(chatPane)
  expect(tabs.inFront(chatPane)).toBe(true)
  const open = () => mountWithApp(NativeChat, { props: { ...props, pane: chatPane }, api, pinia }).wrapper
  const wrapper = open()
  await flushPromises()
  expect(await finishFile(true)).toBe(true)
  await vi.advanceTimersByTimeAsync(180)
  expect(tabs.tabList.map(({ id }) => id)).not.toContain(tab)
  expect(tabs.frontTab?.id).toBe(moved)
  expect(tabs.inFront(chatPane)).toBe(true)
  expect.soft(wrapper.findAll('section.queue li [role="status"]').map((notice) => notice.text())).toEqual([warning])
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)

  expect(await tabs.newWorkspaceTab()).toBe(true)
  expect(tabs.mountedTabs.map(({ id }) => id)).not.toContain(moved)
  await closeChat(wrapper)
  expect(await tabs.showTab(moved)).toBe(true)
  expect(tabs.inFront(chatPane)).toBe(true)
  const reopened = open()
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  expect.soft(chat.server.saved.text).toBe(input)
  paused(reopened, [first.text, second.text])
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(chat.start).toHaveBeenCalledOnce()
})

it('behält den Chatentwurf, wenn das Feld während der Sicherung gesperrt wird', async () => {
  const chat = await closeDuringStart()
  const { api, pinia, start, server } = chat
  const editing = useEditingStore(pinia)
  const tabs = useViewTabsStore(pinia)
  await tabs.newWorkspaceTab()
  await useViewOpenStore(pinia).open({ kind: 'session', id: sessionId, reading: false })
  const tab = tabs.frontTab!.id
  const pane = tabs.paneOfSession(sessionId)!
  const open = () => mountWithApp(NativeChat, { props: { ...props, pane }, api, pinia }).wrapper
  const wrapper = open()
  await flushPromises()

  const saving = deferred<{ reason: 'storage' }>()
  api.native.saveDraft.mockReturnValueOnce(saving.promise)
  await wrapper.get('form textarea').setValue(input)
  await wrapper.get('button.close-pane').trigger('click')
  await flushPromises()
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  expect(editing.asking).toBeUndefined()
  await wrapper.get('button.pane-more').trigger('click')
  await wrapper.get('[data-command="pane-lock"]').trigger('click')
  expect(wrapper.find('button.unlock-pane').exists()).toBe(true)

  saving.resolve({ reason: 'storage' })
  await flushPromises()
  const question = expectChatQuestion(chat)
  const pause = await refuseWithPause(chat)
  expect(editing.asking?.id).toBe(question.id)
  question.resolve('discard')
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(editing.asking).toBeUndefined()
  expect(tabs.frontTab?.id).toBe(tab)
  expect(tabs.paneOfSession(sessionId)).toBe(pane)
  expect(tabs.inFront(pane)).toBe(true)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  expect.soft(wrapper.findAll('section.queue li [role="status"]').map((notice) => notice.text())).toEqual([warning])
  expect.soft(useNativeChatStore(pinia).existing(sessionId)?.queue.items[0]?.id).toBe(pause.id)

  expect(await tabs.newWorkspaceTab()).toBe(true)
  expect(tabs.mountedTabs.map(({ id }) => id)).not.toContain(tab)
  await closeChat(wrapper)
  expect(await tabs.showTab(tab)).toBe(true)
  expect(tabs.inFront(pane)).toBe(true)
  const reopened = open()
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe(input)
  expect.soft(server.saved.text).toBe(input)
  paused(reopened, [first.text, second.text])
  expect(expectWaitingItems(chat).id).toBe(pause.id)
  expect(manualStart(pause.id)).toBe(true)
  expect(start).toHaveBeenCalledOnce()
})
