import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { ChatDraft } from '../../../shared/agent-inbox/chat-writes'
import { inbox } from '../../../shared/contract/inbox'
import { inboxRequest, inboxWriteRefusals } from '../agent-inbox/ipc'
import { api } from '../app/api'

export const useInboxDraftStore = defineStore('inbox-drafts', () => {
  const values = shallowRef(new Map<string, ChatDraft | null>())

  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const pending = new Map<string, Promise<boolean>>()

  function cancel(threadId: string) {
    clearTimeout(timers.get(threadId))
    timers.delete(threadId)
  }

  function set(threadId: string, value: ChatDraft): void {
    cancel(threadId)
    timers.set(
      threadId,
      setTimeout(() => void save(threadId), 500)
    )
    values.value = new Map(values.value).set(threadId, value)
  }

  async function load(threadId: string) {
    if (values.value.has(threadId)) return values.value.get(threadId)
    const saved = await inboxRequest(inbox.chatDraft.input, { threadId }, api.inbox.chatDraft, {
      invalid: null,
      failed: null
    })
    if (saved && !values.value.has(threadId)) values.value = new Map(values.value).set(threadId, saved)
    return values.value.get(threadId)
  }

  function persist(threadId: string, draft: ChatDraft | null) {
    cancel(threadId)
    const previous = pending.get(threadId) ?? Promise.resolve(true)
    const task = previous.then(async () => {
      const result = await inboxRequest(
        inbox.saveChatDraft.input,
        { threadId, draft },
        api.inbox.saveChatDraft,
        inboxWriteRefusals
      )
      return !('reason' in result)
    })
    pending.set(threadId, task)
    void task.then(() => {
      if (pending.get(threadId) === task) pending.delete(threadId)
    })
    return task
  }
  async function save(threadId: string) {
    const value = values.value.get(threadId)
    return value ? persist(threadId, value) : true
  }
  async function clear(threadId: string) {
    values.value = new Map(values.value).set(threadId, null)
    return persist(threadId, null)
  }

  return { values, set, load, save, clear }
})
