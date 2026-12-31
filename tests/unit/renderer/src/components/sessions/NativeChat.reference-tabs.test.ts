/** Ein Tabwechsel während der Dateisicherung darf dem Ausgang des Schließversuchs nicht vorgreifen. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { paused, props } from './native-chat-late-start-world'
import { expectWaitingItems, first, input, refuseWithPause, second, warning } from './native-chat-reference-refusal'
import {
  closeChat,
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

async function parkWhileSaving() {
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

  // LayoutArea hängt beim Wechsel in einen anderen Workspace beide Felder ab.
  expect(await tabs.newWorkspaceTab()).toBe(true)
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
