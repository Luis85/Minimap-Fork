/** Geteilter Workspace-Tab mit offenem Chatstart und geänderter Datei für die Rückfragen beim Verlassen. */
import { flushPromises } from '@vue/test-utils'
import { expect, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { mountWithApp } from '@tests/unit/mount'
import { props } from './native-chat-late-start-world'
import { first, input, pendingStart, type PendingChat, second } from './native-chat-reference-refusal'

const { sessionId } = props

export function closeChat(wrapper: PendingChat['wrapper']) {
  wrapper.unmount()
  return flushPromises()
}

export async function closeDuringStart() {
  const chat = await pendingStart()
  const { wrapper, server } = chat
  await closeChat(wrapper)
  expect(server.saved.items).toEqual([first, second])
  return chat
}

export const file = 'Plan.md'

export async function prepareFailedLeave({ wrapper, api }: PendingChat) {
  await wrapper.get('form textarea').setValue(input)
  api.native.saveDraft.mockResolvedValueOnce({ reason: 'storage' })
}

export function expectChatQuestion({ api, pinia }: PendingChat) {
  const { saveDraft } = api.native
  const question = useEditingStore(pinia).asking
  expect(saveDraft).toHaveBeenCalledOnce()
  expect(saveDraft.mock.calls[0]![0].draft.text).toBe(input)
  expect(question?.message).toBe('Chatentwurf nicht gespeichert')
  return question!
}

export function expectFileQuestion(editing: ReturnType<typeof useEditingStore>) {
  expect(editing.asking?.message).toContain(file)
  return editing.asking!
}

export async function reopenInSplitTab(isDirty = () => true) {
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
